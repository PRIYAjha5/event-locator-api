// models/Event.js
// Mongoose schema and model for Event

const mongoose = require("mongoose");

// Define the Event Schema
const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },

    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },

    category: {
      type: String,
      required: [true, "Event category is required"],
      // Predefined event categories
      enum: [
        "music",
        "sports",
        "tech",
        "food",
        "art",
        "education",
        "health",
        "business",
        "other",
      ],
      lowercase: true,
    },

    eventDate: {
      type: Date,
      required: [true, "Event date is required"],
    },

    eventTime: {
      type: String,
      required: [true, "Event time is required"],
      // Matches time format like "10:30 AM" or "14:00"
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](\s?(AM|PM))?$/i, "Please provide a valid time (e.g. 10:30 AM or 14:00)"],
    },

    venue: {
      type: String,
      required: [true, "Venue is required"],
      trim: true,
      maxlength: [200, "Venue cannot exceed 200 characters"],
    },

    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
      lowercase: true, // Store city in lowercase for consistent searching
    },

    // GeoJSON location for geospatial queries (nearby events)
    location: {
      type: {
        type: String,
        enum: ["Point"], // GeoJSON type must be "Point"
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude] - GeoJSON uses lng first
        validate: {
          validator: function (coords) {
            // Validate: longitude between -180 and 180, latitude between -90 and 90
            return (
              coords.length === 2 &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90
            );
          },
          message: "Invalid coordinates. Longitude: -180 to 180, Latitude: -90 to 90",
        },
      },
    },

    organizer: {
      type: String,
      required: [true, "Organizer name is required"],
      trim: true,
      maxlength: [100, "Organizer name cannot exceed 100 characters"],
    },

    ticketPrice: {
      type: Number,
      default: 0,
      min: [0, "Ticket price cannot be negative"], // Validation: no negative prices
    },

    availableSeats: {
      type: Number,
      required: [true, "Available seats is required"],
      min: [1, "Available seats must be at least 1"], // Validation: must be positive
    },

    image: {
      type: String,
      default: "", // URL to event image (optional)
    },

    // Reference to the User who created this event
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // References the User model
      required: true,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// ─── INDEXES ────────────────────────────────────────────────────────────────────
// Create a 2dsphere index on location for geospatial queries (nearby events)
eventSchema.index({ location: "2dsphere" });

// Text index for searching events by title and description
eventSchema.index({ title: "text", description: "text" });

// Index for city-based filtering (faster queries)
eventSchema.index({ city: 1 });

// Index for category-based filtering
eventSchema.index({ category: 1 });

// Index for date-based sorting
eventSchema.index({ eventDate: 1 });

// Create and export the Event model
const Event = mongoose.model("Event", eventSchema);
module.exports = Event;
