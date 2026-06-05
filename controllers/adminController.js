// controllers/adminController.js
// Admin-only operations: manage users, events, and reports

const User = require("../models/User");
const Event = require("../models/Event");
const Registration = require("../models/Registration");

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all users (admin only)
// @route   GET /api/admin/users
// @access  Private/Admin
// ─────────────────────────────────────────────────────────────────────────────
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build filter
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      // Search by name or email
      filter.$or = [
        { name: { $regex: search, $options: "i" } }, // case-insensitive regex search
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(filter)
      .select("-password") // Never return passwords
      .sort("-createdAt")  // Newest users first
      .skip(skip)
      .limit(limitNum);

    const total = await User.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "All users fetched successfully",
      data: users,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalUsers: total,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching users",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all events (admin view with all details)
// @route   GET /api/admin/events
// @access  Private/Admin
// ─────────────────────────────────────────────────────────────────────────────
const getAllEventsAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 20, city, category, search } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (city) filter.city = city.toLowerCase();
    if (category) filter.category = category.toLowerCase();
    if (search) filter.$text = { $search: search };

    const events = await Event.find(filter)
      .populate("createdBy", "name email role") // Include creator details
      .sort("-createdAt")
      .skip(skip)
      .limit(limitNum);

    const total = await Event.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "All events fetched successfully (admin view)",
      data: events,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalEvents: total,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching events",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Delete any event (admin can delete inappropriate events)
// @route   DELETE /api/admin/events/:id
// @access  Private/Admin
// ─────────────────────────────────────────────────────────────────────────────
const deleteEventAdmin = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Also delete all registrations for this event to keep DB clean
    await Registration.deleteMany({ eventId: req.params.id });

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: "Event and all its registrations have been deleted by admin",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error deleting event",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get a single user's details (admin view)
// @route   GET /api/admin/users/:id
// @access  Private/Admin
// ─────────────────────────────────────────────────────────────────────────────
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Also get count of events created by this user and their registrations
    const eventsCreated = await Event.countDocuments({ createdBy: req.params.id });
    const eventsRegistered = await Registration.countDocuments({ userId: req.params.id });

    res.status(200).json({
      success: true,
      message: "User details fetched",
      data: {
        ...user.toObject(),
        stats: { eventsCreated, eventsRegistered },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching user",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Delete a user account (admin only)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
// ─────────────────────────────────────────────────────────────────────────────
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account.",
      });
    }

    // Clean up: delete user's events and registrations
    const userEvents = await Event.find({ createdBy: req.params.id });
    const userEventIds = userEvents.map((e) => e._id);

    // Delete all registrations for events created by this user
    await Registration.deleteMany({ eventId: { $in: userEventIds } });
    // Delete all events created by this user
    await Event.deleteMany({ createdBy: req.params.id });
    // Delete all registrations where this user registered for other events
    await Registration.deleteMany({ userId: req.params.id });
    // Finally delete the user
    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: "User and all associated data deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error deleting user",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get dashboard stats (admin overview)
// @route   GET /api/admin/stats
// @access  Private/Admin
// ─────────────────────────────────────────────────────────────────────────────
const getDashboardStats = async (req, res) => {
  try {
    // Run all count queries in parallel using Promise.all for efficiency
    const [totalUsers, totalEvents, totalRegistrations, upcomingEvents] =
      await Promise.all([
        User.countDocuments(),
        Event.countDocuments(),
        Registration.countDocuments(),
        Event.countDocuments({ eventDate: { $gte: new Date() } }),
      ]);

    res.status(200).json({
      success: true,
      message: "Dashboard stats fetched successfully",
      data: {
        totalUsers,
        totalEvents,
        totalRegistrations,
        upcomingEvents,
        pastEvents: totalEvents - upcomingEvents,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching stats",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

module.exports = {
  getAllUsers,
  getAllEventsAdmin,
  deleteEventAdmin,
  getUserById,
  deleteUser,
  getDashboardStats,
};
