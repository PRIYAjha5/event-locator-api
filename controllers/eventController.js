// controllers/eventController.js
// Handles all event CRUD operations + search and filtering

const Event = require("../models/Event");

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Create a new event
// @route   POST /api/events
// @access  Private (logged-in users only)
// ─────────────────────────────────────────────────────────────────────────────
const createEvent = async (req, res) => {
  try {
    const {
      title, description, category, eventDate, eventTime,
      venue, city, organizer, ticketPrice, availableSeats, image,
      latitude, longitude,
    } = req.body;

    // Build event data object
    const eventData = {
      title, description, category, eventDate, eventTime,
      venue, city: city.toLowerCase(), organizer,
      ticketPrice: ticketPrice || 0,
      availableSeats,
      image: image || "",
      createdBy: req.user._id, // Set from protect middleware
    };

    // If coordinates are provided, add GeoJSON location
    if (latitude !== undefined && longitude !== undefined) {
      eventData.location = {
        type: "Point",
        coordinates: [parseFloat(longitude), parseFloat(latitude)], // GeoJSON: [lng, lat]
      };
    }

    const event = await Event.create(eventData);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error creating event",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all events with search, filter, and pagination
// @route   GET /api/events
// @access  Public
// Query params: page, limit, city, category, search, sort
// ─────────────────────────────────────────────────────────────────────────────
const getAllEvents = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      city,
      category,
      search,
      sort = "-eventDate", // Default: newest first (minus = descending)
    } = req.query;

    // Build filter object dynamically
    const filter = {};

    // Filter by city (case-insensitive)
    if (city) {
      filter.city = city.toLowerCase();
    }

    // Filter by category
    if (category) {
      filter.category = category.toLowerCase();
    }

    // Text search in title and description
    if (search) {
      filter.$text = { $search: search };
    }

    // Calculate pagination values
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum; // How many documents to skip

    // Execute query with filters, sorting, and pagination
    const events = await Event.find(filter)
      .populate("createdBy", "name email") // Join user data
      .sort(sort)
      .skip(skip)
      .limit(limitNum);

    // Count total documents matching filter (for pagination metadata)
    const total = await Event.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "Events fetched successfully",
      data: events,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalEvents: total,
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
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
// @desc    Get a single event by ID
// @route   GET /api/events/:id
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("createdBy", "name email city"); // Include organizer info

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event fetched successfully",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching event",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (only the event creator)
// ─────────────────────────────────────────────────────────────────────────────
const updateEvent = async (req, res) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Authorization check: only the creator can update their event
    // event.createdBy is an ObjectId, req.user._id is also an ObjectId
    // .toString() converts both to strings for comparison
    if (event.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized. You can only update your own events.",
      });
    }

    // Handle location update if coordinates are provided
    if (req.body.latitude !== undefined && req.body.longitude !== undefined) {
      req.body.location = {
        type: "Point",
        coordinates: [parseFloat(req.body.longitude), parseFloat(req.body.latitude)],
      };
    }

    // If city is being updated, normalize to lowercase
    if (req.body.city) {
      req.body.city = req.body.city.toLowerCase();
    }

    // Update the event with new data
    // { new: true } returns the updated document instead of the old one
    // { runValidators: true } runs schema validators on update
    event = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error updating event",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (only the event creator or admin)
// ─────────────────────────────────────────────────────────────────────────────
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Authorization: only creator or admin can delete
    if (
      event.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized. You can only delete your own events.",
      });
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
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
// @desc    Search events by city
// @route   GET /api/events/search?city=Delhi
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const searchEventsByCity = async (req, res) => {
  try {
    const { city, page = 1, limit = 10 } = req.query;

    if (!city) {
      return res.status(400).json({
        success: false,
        message: "Please provide a city name to search",
      });
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const events = await Event.find({ city: city.toLowerCase() })
      .populate("createdBy", "name email")
      .sort("-eventDate")
      .skip(skip)
      .limit(limitNum);

    const total = await Event.countDocuments({ city: city.toLowerCase() });

    res.status(200).json({
      success: true,
      message: `Events in ${city} fetched successfully`,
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
      message: "Server error searching events",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get events by category
// @route   GET /api/events/category/:category
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const getEventsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const events = await Event.find({ category: category.toLowerCase() })
      .populate("createdBy", "name email")
      .sort("-eventDate")
      .skip(skip)
      .limit(limitNum);

    const total = await Event.countDocuments({ category: category.toLowerCase() });

    res.status(200).json({
      success: true,
      message: `${category} events fetched successfully`,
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
      message: "Server error fetching events by category",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get upcoming events (future dates, sorted by nearest first)
// @route   GET /api/events/upcoming
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const getUpcomingEvents = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Filter events where eventDate is greater than now
    const events = await Event.find({ eventDate: { $gte: new Date() } })
      .populate("createdBy", "name email")
      .sort("eventDate") // Ascending: nearest event first
      .skip(skip)
      .limit(limitNum);

    const total = await Event.countDocuments({ eventDate: { $gte: new Date() } });

    res.status(200).json({
      success: true,
      message: "Upcoming events fetched successfully",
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
      message: "Server error fetching upcoming events",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Find nearby events using geospatial query
// @route   GET /api/events/nearby?lat=28.6&lng=77.2&radius=10
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const getNearbyEvents = async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query; // radius in km

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: "Please provide latitude (lat) and longitude (lng) query parameters",
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusInMeters = parseFloat(radius) * 1000; // Convert km to meters

    // MongoDB $nearSphere geospatial query
    // Requires a 2dsphere index on the location field (defined in Event model)
    const events = await Event.find({
      location: {
        $nearSphere: {
          $geometry: {
            type: "Point",
            coordinates: [longitude, latitude], // GeoJSON: [lng, lat]
          },
          $maxDistance: radiusInMeters, // Maximum distance in meters
        },
      },
    })
      .populate("createdBy", "name email")
      .limit(20); // Limit nearby results

    res.status(200).json({
      success: true,
      message: `Events within ${radius}km radius fetched successfully`,
      data: events,
      total: events.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching nearby events",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

module.exports = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  searchEventsByCity,
  getEventsByCategory,
  getUpcomingEvents,
  getNearbyEvents,
};
