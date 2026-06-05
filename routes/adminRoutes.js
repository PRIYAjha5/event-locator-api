// routes/adminRoutes.js
// Admin-only routes for managing users and events

const express = require("express");
const router = express.Router();

// Import controller functions
const {
  getAllUsers,
  getAllEventsAdmin,
  deleteEventAdmin,
  getUserById,
  deleteUser,
  getDashboardStats,
} = require("../controllers/adminController");

// Import middleware
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const { validateObjectId } = require("../middleware/validateMiddleware");

// ─── MIDDLEWARE CHAIN ─────────────────────────────────────────────────────────
// ALL admin routes require:
// 1. protect: valid JWT token
// 2. adminOnly: user must have role === 'admin'
// We apply both to the entire router using router.use()
router.use(protect);    // Step 1: Verify JWT
router.use(adminOnly);  // Step 2: Check admin role

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// GET /api/admin/stats - dashboard statistics
router.get("/stats", getDashboardStats);

// GET /api/admin/users - list all users
router.get("/users", getAllUsers);

// GET    /api/admin/users/:id - get specific user
// DELETE /api/admin/users/:id - delete a user
router
  .route("/users/:id")
  .get(validateObjectId, getUserById)
  .delete(validateObjectId, deleteUser);

// GET /api/admin/events - list all events (admin view)
router.get("/events", getAllEventsAdmin);

// DELETE /api/admin/events/:id - delete any event
router.delete("/events/:id", validateObjectId, deleteEventAdmin);

module.exports = router;
