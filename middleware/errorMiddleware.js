// middleware/errorMiddleware.js
// Global error handling middleware - catches all errors thrown in controllers

/**
 * errorHandler - Centralized error handler
 *
 * This middleware is registered LAST in server.js (after all routes).
 * When any controller calls next(error) or throws an error,
 * Express automatically routes it here.
 *
 * @param {Error} err - The error object
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Next middleware function (required for error handlers)
 */
const errorHandler = (err, req, res, next) => {
  // Use the error's status code or default to 500 (Internal Server Error)
  let statusCode = err.statusCode || res.statusCode === 200 ? err.statusCode || 500 : res.statusCode;
  let message = err.message || "Internal Server Error";

  // ─── MONGOOSE SPECIFIC ERROR HANDLING ──────────────────────────────────────

  // CastError: Invalid MongoDB ObjectId (e.g., malformed ID in URL)
  if (err.name === "CastError") {
    statusCode = 404;
    message = `Resource not found. Invalid ID: ${err.value}`;
  }

  // ValidationError: Mongoose schema validation failed
  if (err.name === "ValidationError") {
    statusCode = 400;
    // Collect all validation error messages into one string
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");
  }

  // Duplicate key error (e.g., registering with an already-used email)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} already exists. Please use a different ${field}.`;
  }

  // JWT errors (invalid or expired tokens)
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token. Please login again.";
  }
  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired. Please login again.";
  }

  // Send the error response
  res.status(statusCode).json({
    success: false,
    message,
    // Only show stack trace in development mode for debugging
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
};

/**
 * notFound - Handles requests to routes that don't exist
 * This middleware is placed before errorHandler in server.js
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error); // Pass to errorHandler
};

module.exports = { errorHandler, notFound };
