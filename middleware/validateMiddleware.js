// middleware/validateMiddleware.js
// Validation rules using express-validator

const { body, param, query, validationResult } = require("express-validator");

/**
 * handleValidationErrors - Checks for validation errors and sends a 400 response if any exist
 * This function is appended to every validation chain
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

// ─── AUTH VALIDATIONS ────────────────────────────────────────────────────────

// Validation rules for user registration
const validateRegister = [
  body("name")
    .trim()
    .notEmpty().withMessage("Name is required")
    .isLength({ min: 2, max: 50 }).withMessage("Name must be between 2 and 50 characters"),

  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Please provide a valid email address")
    .normalizeEmail(), // Converts to lowercase and removes dots in Gmail

  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters")
    .matches(/\d/).withMessage("Password must contain at least one number"),

  body("city")
    .optional()
    .trim()
    .isLength({ max: 50 }).withMessage("City name cannot exceed 50 characters"),

  handleValidationErrors,
];

// Validation rules for user login
const validateLogin = [
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Please provide a valid email address"),

  body("password")
    .notEmpty().withMessage("Password is required"),

  handleValidationErrors,
];

// ─── EVENT VALIDATIONS ───────────────────────────────────────────────────────

// Validation rules for creating/updating an event
const validateEvent = [
  body("title")
    .trim()
    .notEmpty().withMessage("Event title is required")
    .isLength({ min: 3, max: 100 }).withMessage("Title must be between 3 and 100 characters"),

  body("description")
    .trim()
    .notEmpty().withMessage("Description is required")
    .isLength({ min: 10, max: 2000 }).withMessage("Description must be between 10 and 2000 characters"),

  body("category")
    .trim()
    .notEmpty().withMessage("Category is required")
    .isIn(["music", "sports", "tech", "food", "art", "education", "health", "business", "other"])
    .withMessage("Invalid category. Choose from: music, sports, tech, food, art, education, health, business, other"),

  body("eventDate")
    .notEmpty().withMessage("Event date is required")
    .isISO8601().withMessage("Please provide a valid date (YYYY-MM-DD)")
    .custom((value) => {
      if (new Date(value) < new Date()) {
        throw new Error("Event date must be in the future");
      }
      return true;
    }),

  body("eventTime")
    .notEmpty().withMessage("Event time is required")
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](\s?(AM|PM))?$/i)
    .withMessage("Please provide a valid time (e.g. 10:30 AM or 14:00)"),

  body("venue")
    .trim()
    .notEmpty().withMessage("Venue is required")
    .isLength({ max: 200 }).withMessage("Venue cannot exceed 200 characters"),

  body("city")
    .trim()
    .notEmpty().withMessage("City is required"),

  body("organizer")
    .trim()
    .notEmpty().withMessage("Organizer name is required")
    .isLength({ max: 100 }).withMessage("Organizer name cannot exceed 100 characters"),

  body("ticketPrice")
    .optional()
    .isNumeric().withMessage("Ticket price must be a number")
    .custom((value) => {
      if (value < 0) throw new Error("Ticket price cannot be negative");
      return true;
    }),

  body("availableSeats")
    .notEmpty().withMessage("Available seats is required")
    .isInt({ min: 1 }).withMessage("Available seats must be a positive integer"),

  // Validate coordinates (optional but if provided must be valid)
  body("location.coordinates")
    .optional()
    .isArray({ min: 2, max: 2 }).withMessage("Coordinates must be an array of [longitude, latitude]")
    .custom((coords) => {
      const [lng, lat] = coords;
      if (lng < -180 || lng > 180) throw new Error("Longitude must be between -180 and 180");
      if (lat < -90 || lat > 90) throw new Error("Latitude must be between -90 and 90");
      return true;
    }),

  handleValidationErrors,
];

// Validation for MongoDB ObjectId parameters in URL
const validateObjectId = [
  param("id")
    .isMongoId().withMessage("Invalid ID format"),
  handleValidationErrors,
];

const validateEventId = [
  param("eventId")
    .isMongoId().withMessage("Invalid event ID format"),
  handleValidationErrors,
];

module.exports = {
  validateRegister,
  validateLogin,
  validateEvent,
  validateObjectId,
  validateEventId,
  handleValidationErrors,
};
