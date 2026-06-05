// routes/authRoutes.js
// Authentication routes: register, login, profile

const express = require("express");
const router = express.Router();

// Import controller functions
const { registerUser, loginUser, getUserProfile } = require("../controllers/authController");

// Import middleware
const { protect } = require("../middleware/authMiddleware");
const { validateRegister, validateLogin } = require("../middleware/validateMiddleware");
const { authRateLimitMiddleware } = require("../middleware/rateLimiter");

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// POST /api/auth/register
// Public route - no token needed
// Middleware chain: authRateLimitMiddleware → validateRegister → registerUser
router.post(
  "/register",
  authRateLimitMiddleware, // Rate limit: prevent spam registrations
  validateRegister,        // Validate input fields
  registerUser             // Controller: create user
);

// POST /api/auth/login
// Public route
router.post(
  "/login",
  authRateLimitMiddleware, // Rate limit: prevent brute-force attacks
  validateLogin,           // Validate email and password
  loginUser                // Controller: authenticate and return token
);

// GET /api/auth/profile
// Private route - requires JWT token
router.get(
  "/profile",
  protect,         // Verify JWT token and attach req.user
  getUserProfile   // Controller: return user data
);

module.exports = router;
