// models/Registration.js
// Mongoose schema and model for Event Registration

const mongoose = require("mongoose");

// Define the Registration Schema
const registrationSchema = new mongoose.Schema(
  {
    // Reference to the User who registered
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // References the User model
      required: [true, "User ID is required"],
    },

    // Reference to the Event being registered for
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event", // References the Event model
      required: [true, "Event ID is required"],
    },

    registrationDate: {
      type: Date,
      default: Date.now, // Automatically set to current date/time
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded"],
      default: "pending",
    },

    attendanceStatus: {
      type: String,
      enum: ["registered", "attended", "cancelled", "no-show"],
      default: "registered",
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// ─── COMPOUND INDEX ─────────────────────────────────────────────────────────────
// Prevent duplicate registrations: a user can only register ONCE per event
// This creates a unique index on the combination of userId + eventId
registrationSchema.index({ userId: 1, eventId: 1 }, { unique: true });

// Create and export the Registration model
const Registration = mongoose.model("Registration", registrationSchema);
module.exports = Registration;
