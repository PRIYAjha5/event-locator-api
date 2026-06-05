// routes/eventRoutes.js
// Event CRUD routes + search and filter routes

const express = require("express");
const router = express.Router();

// Import controller functions
const {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  searchEventsByCity,
  getEventsByCategory,
  getUpcomingEvents,
  getNearbyEvents,
} = require("../controllers/eventController");

// Import middleware
const { protect } = require("../middleware/authMiddleware");
const { validateEvent, validateObjectId } = require("../middleware/validateMiddleware");
const { rateLimitMiddleware } = require("../middleware/rateLimiter");

// ─── SPECIAL ROUTES (must come BEFORE /:id routes to avoid conflicts) ────────

// GET /api/events/upcoming
// Public - get all future events sorted by nearest date
router.get("/upcoming", rateLimitMiddleware, getUpcomingEvents);

// GET /api/events/nearby?lat=28.6&lng=77.2&radius=10
// Public - find events near given coordinates
router.get("/nearby", rateLimitMiddleware, getNearbyEvents);

// GET /api/events/search?city=Delhi
// Public - search events by city name
router.get("/search", rateLimitMiddleware, searchEventsByCity);

// GET /api/events/category/:category
// Public - get events filtered by category (music, sports, tech, etc.)
router.get("/category/:category", rateLimitMiddleware, getEventsByCategory);

// ─── GENERAL CRUD ROUTES ──────────────────────────────────────────────────────

// GET /api/events  - get all events (with optional filters and pagination)
// POST /api/events - create a new event (private)
router
  .route("/")
  .get(rateLimitMiddleware, getAllEvents)
  .post(rateLimitMiddleware, protect, validateEvent, createEvent);

// GET    /api/events/:id - get single event by ID
// PUT    /api/events/:id - update an event (private, creator only)
// DELETE /api/events/:id - delete an event (private, creator or admin)
router
  .route("/:id")
  .get(rateLimitMiddleware, validateObjectId, getEventById)
  .put(rateLimitMiddleware, protect, validateObjectId, updateEvent)
  .delete(rateLimitMiddleware, protect, validateObjectId, deleteEvent);

module.exports = router;
