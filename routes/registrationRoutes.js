// routes/registrationRoutes.js
// Event registration routes

const express = require("express");
const router = express.Router();

// Import controller functions
const {
  registerForEvent,
  cancelRegistration,
  getMyRegisteredEvents,
  getEventParticipants,
} = require("../controllers/registrationController");

// Import middleware
const { protect } = require("../middleware/authMiddleware");
const { validateEventId } = require("../middleware/validateMiddleware");
const { rateLimitMiddleware } = require("../middleware/rateLimiter");

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// GET /api/registrations/my-events
// Private - get all events the logged-in user has registered for
// NOTE: This route must come BEFORE /:eventId routes to avoid "my-events" being treated as an ID
router.get(
  "/my-events",
  rateLimitMiddleware,
  protect,
  getMyRegisteredEvents
);

// POST /api/registrations/:eventId
// Private - register for a specific event
router.post(
  "/:eventId",
  rateLimitMiddleware,
  protect,
  validateEventId,
  registerForEvent
);

// DELETE /api/registrations/:eventId
// Private - cancel registration for a specific event
router.delete(
  "/:eventId",
  rateLimitMiddleware,
  protect,
  validateEventId,
  cancelRegistration
);

// GET /api/registrations/:eventId/participants
// Private (event creator or admin) - view all participants of an event
router.get(
  "/:eventId/participants",
  rateLimitMiddleware,
  protect,
  validateEventId,
  getEventParticipants
);

module.exports = router;
