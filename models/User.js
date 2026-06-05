// models/User.js
// Mongoose schema and model for User

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Define the User Schema
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true, // Removes extra whitespace
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // No two users can have the same email
      lowercase: true, // Store email in lowercase
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email",
      ],
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // Password won't be returned in queries by default
    },

    role: {
      type: String,
      enum: ["user", "admin"], // Only these two roles are allowed
      default: "user", // Default role is 'user'
    },

    city: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  }
);

// ─── PRE-SAVE MIDDLEWARE ────────────────────────────────────────────────────────
// This runs BEFORE saving a user document to the database
// It hashes the password so we never store plain text passwords
userSchema.pre("save", async function (next) {
  // Only hash if password field was modified (avoid re-hashing on other updates)
  if (!this.isModified("password")) return next();

  // Generate a salt (random data added to password before hashing)
  // saltRounds = 12 means bcrypt will run 2^12 = 4096 iterations (more secure)
  const salt = await bcrypt.genSalt(12);

  // Hash the password with the salt
  this.password = await bcrypt.hash(this.password, salt);

  next(); // Continue to save
});

// ─── INSTANCE METHOD ────────────────────────────────────────────────────────────
// Custom method to compare entered password with hashed password in DB
userSchema.methods.comparePassword = async function (enteredPassword) {
  // bcrypt.compare returns true if passwords match, false otherwise
  return await bcrypt.compare(enteredPassword, this.password);
};

// Create and export the User model
const User = mongoose.model("User", userSchema);
module.exports = User;
