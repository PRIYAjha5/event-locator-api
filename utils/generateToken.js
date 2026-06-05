// utils/generateToken.js
// Utility function to generate JWT tokens for authentication

const jwt = require("jsonwebtoken");

/**
 * generateToken - Creates a signed JWT token for a given user ID
 * @param {string} userId - The MongoDB _id of the user
 * @returns {string} - A signed JWT token string
 *
 * How JWT works:
 * 1. We sign a payload (userId) with a secret key
 * 2. The token is sent to the client after login/register
 * 3. Client includes the token in Authorization header for protected routes
 * 4. Server verifies the token using the same secret key
 */
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId }, // Payload: what we store inside the token
    process.env.JWT_SECRET, // Secret key from .env file
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" } // Token expiry time
  );
};

module.exports = generateToken;
