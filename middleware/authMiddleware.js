// middleware/authMiddleware.js
// Protects routes by verifying the JWT token in the Authorization header

const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * protect - Middleware to authenticate requests using JWT
 *
 * How it works:
 * 1. Client sends request with header: Authorization: Bearer <token>
 * 2. We extract the token from the header
 * 3. We verify the token using our JWT_SECRET
 * 4. We find the user from the decoded token's id
 * 5. We attach the user to req.user so controllers can use it
 * 6. If anything fails, we return 401 Unauthorized
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check if Authorization header exists and starts with "Bearer"
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      // Extract token: "Bearer eyJhbGci..." → "eyJhbGci..."
      token = req.headers.authorization.split(" ")[1];
    }

    // If no token found, reject the request
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided. Please login first.",
      });
    }

    // Verify the token - this will throw an error if invalid or expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find the user by the id stored in the token
    // We exclude the password field for security
    const user = await User.findById(decoded.id).select("-password");

    // If user no longer exists (e.g., was deleted)
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User belonging to this token no longer exists.",
      });
    }

    // Attach user to request object - accessible in all subsequent middleware/controllers
    req.user = user;

    next(); // Pass control to the next middleware or controller
  } catch (error) {
    // Handle specific JWT errors
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid token. Please login again.",
      });
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token has expired. Please login again.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Not authorized to access this route.",
    });
  }
};

module.exports = { protect };
