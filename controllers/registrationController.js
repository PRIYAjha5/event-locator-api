// controllers/registrationController.js
// Handles event registration, cancellation, and participant management

const Registration = require("../models/Registration");
const Event = require("../models/Event");

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Register for an event
// @route   POST /api/registrations/:eventId
// @access  Private (logged-in users)
// ─────────────────────────────────────────────────────────────────────────────
const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user._id; // From protect middleware

    // Step 1: Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Step 2: Check if event date has already passed
    if (new Date(event.eventDate) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Cannot register for a past event",
      });
    }

    // Step 3: Check if there are available seats
    if (event.availableSeats <= 0) {
      return res.status(400).json({
        success: false,
        message: "Sorry, this event is fully booked. No seats available.",
      });
    }

    // Step 4: Check for duplicate registration
    // The compound index (userId + eventId) in Registration model prevents duplicates at DB level,
    // but we check first to give a friendly error message
    const existingRegistration = await Registration.findOne({ userId, eventId });
    if (existingRegistration) {
      return res.status(400).json({
        success: false,
        message: "You are already registered for this event.",
      });
    }

    // Step 5: Prevent event organizer from registering for their own event
    if (event.createdBy.toString() === userId.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot register for an event you created.",
      });
    }

    // Step 6: Create the registration
    const registration = await Registration.create({
      userId,
      eventId,
      paymentStatus: event.ticketPrice > 0 ? "pending" : "completed",
    });

    // Step 7: Decrease available seats by 1
    await Event.findByIdAndUpdate(eventId, {
      $inc: { availableSeats: -1 }, // $inc decrements by 1
    });

    // Step 8: Return populated registration data
    const populatedRegistration = await Registration.findById(registration._id)
      .populate("eventId", "title eventDate venue city ticketPrice")
      .populate("userId", "name email");

    res.status(201).json({
      success: true,
      message: "Successfully registered for the event",
      data: populatedRegistration,
    });
  } catch (error) {
    // Handle duplicate key error from MongoDB (in case of race condition)
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "You are already registered for this event.",
      });
    }
    res.status(500).json({
      success: false,
      message: "Server error during event registration",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Cancel registration for an event
// @route   DELETE /api/registrations/:eventId
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const cancelRegistration = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user._id;

    // Find the registration
    const registration = await Registration.findOne({ userId, eventId });
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: "Registration not found. You are not registered for this event.",
      });
    }

    // Check if cancellation is still allowed (e.g., not after event date)
    const event = await Event.findById(eventId);
    if (event && new Date(event.eventDate) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Cannot cancel registration for a past event.",
      });
    }

    // Delete the registration
    await registration.deleteOne();

    // Restore the available seat
    await Event.findByIdAndUpdate(eventId, {
      $inc: { availableSeats: 1 }, // $inc increments by 1
    });

    res.status(200).json({
      success: true,
      message: "Registration cancelled successfully. Seat has been freed.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error cancelling registration",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all events the logged-in user is registered for
// @route   GET /api/registrations/my-events
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getMyRegisteredEvents = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Find all registrations for this user and populate event details
    const registrations = await Registration.find({ userId })
      .populate({
        path: "eventId",
        select: "title description category eventDate eventTime venue city ticketPrice availableSeats organizer",
        populate: { path: "createdBy", select: "name email" },
      })
      .sort("-createdAt") // Most recent registration first
      .skip(skip)
      .limit(limitNum);

    const total = await Registration.countDocuments({ userId });

    res.status(200).json({
      success: true,
      message: "Your registered events fetched successfully",
      data: registrations,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalRegistrations: total,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching your events",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all participants of a specific event
// @route   GET /api/registrations/:eventId/participants
// @access  Private (event creator or admin)
// ─────────────────────────────────────────────────────────────────────────────
const getEventParticipants = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // Verify event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Authorization: only event creator or admin can view participants
    if (
      event.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized. Only event organizer or admin can view participants.",
      });
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const participants = await Registration.find({ eventId })
      .populate("userId", "name email city createdAt")
      .sort("-createdAt")
      .skip(skip)
      .limit(limitNum);

    const total = await Registration.countDocuments({ eventId });

    res.status(200).json({
      success: true,
      message: "Event participants fetched successfully",
      data: participants,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalParticipants: total,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching participants",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

module.exports = {
  registerForEvent,
  cancelRegistration,
  getMyRegisteredEvents,
  getEventParticipants,
};
