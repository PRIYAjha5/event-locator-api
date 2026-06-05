// middleware/adminMiddleware.js
// Restricts access to admin-only routes

/**
 * adminOnly - Middleware that checks if the logged-in user has admin role
 *
 * IMPORTANT: This middleware must be used AFTER the 'protect' middleware
 * because it relies on req.user being set by protect.
 *
 * Usage in routes: router.get('/admin/users', protect, adminOnly, controller)
 */
const adminOnly = (req, res, next) => {
  // req.user is set by the protect middleware
  if (req.user && req.user.role === "admin") {
    // User is an admin, allow access
    next();
  } else {
    // User is not an admin, deny access
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin privileges required.",
    });
  }
};

module.exports = { adminOnly };
