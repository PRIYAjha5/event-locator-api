// controllers/authController.js
// Handles user registration, login, and profile

const User = require("../models/User");
const generateToken = require("../utils/generateToken");

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public (no token required)
// ─────────────────────────────────────────────────────────────────────────────
const registerUser = async (req, res) => {
  try {
    const { name, email, password, city } = req.body;

    // Check if a user with the same email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered. Please use a different email or login.",
      });
    }

    // Create the new user
    // Note: Password hashing happens automatically in the User model's pre-save hook
    const user = await User.create({
      name,
      email,
      password,
      city: city || "",
    });

    // Generate JWT token for the newly created user
    const token = generateToken(user._id);

    // Send response (exclude password from response)
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city,
        token, // Client should store this token for future requests
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during registration",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Login user and return JWT token
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email - we explicitly select password since it has select:false in schema
    const user = await User.findOne({ email }).select("+password");

    // Check if user exists AND password matches
    // We use user.comparePassword() - the custom method defined in the User model
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Generate JWT token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city,
        token,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during login",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get current logged-in user profile
// @route   GET /api/auth/profile
// @access  Private (requires valid JWT token)
// ─────────────────────────────────────────────────────────────────────────────
const getUserProfile = async (req, res) => {
  try {
    // req.user is set by the protect middleware (authMiddleware.js)
    // The user is already fetched there, so no extra DB query needed
    const user = req.user;

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching profile",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

module.exports = { registerUser, loginUser, getUserProfile };
