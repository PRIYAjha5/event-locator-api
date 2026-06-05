// middleware/rateLimiter.js
// Rate limiting to prevent abuse and brute-force attacks

const { RateLimiterMemory } = require("rate-limiter-flexible");

/**
 * Rate Limiting Strategy:
 * - General API: 100 requests per 15 minutes per IP
 * - Auth routes: 10 login attempts per 15 minutes per IP (stricter)
 *
 * This uses in-memory storage. For production with multiple servers,
 * use RateLimiterRedis instead.
 */

// ─── GENERAL API RATE LIMITER ────────────────────────────────────────────────
const generalLimiter = new RateLimiterMemory({
  points: 100,       // Number of requests allowed
  duration: 15 * 60, // Per 15 minutes (in seconds)
});

// ─── STRICT AUTH RATE LIMITER ────────────────────────────────────────────────
// Stricter limits for auth endpoints to prevent brute-force attacks
const authLimiter = new RateLimiterMemory({
  points: 10,        // Only 10 login attempts
  duration: 15 * 60, // Per 15 minutes
  blockDuration: 15 * 60, // Block for 15 minutes after exhausting points
});

/**
 * rateLimitMiddleware - General rate limiter middleware
 * Uses client's IP address as the key
 */
const rateLimitMiddleware = async (req, res, next) => {
  try {
    // Use IP address as the unique key for rate limiting
    await generalLimiter.consume(req.ip);
    next();
  } catch (rejRes) {
    // Rate limit exceeded
    const retryAfter = Math.ceil(rejRes.msBeforeNext / 1000); // Seconds until reset
    res.set("Retry-After", retryAfter);
    return res.status(429).json({
      success: false,
      message: `Too many requests. Please try again after ${retryAfter} seconds.`,
    });
  }
};

/**
 * authRateLimitMiddleware - Strict rate limiter for auth routes
 */
const authRateLimitMiddleware = async (req, res, next) => {
  try {
    await authLimiter.consume(req.ip);
    next();
  } catch (rejRes) {
    const retryAfter = Math.ceil(rejRes.msBeforeNext / 1000);
    res.set("Retry-After", retryAfter);
    return res.status(429).json({
      success: false,
      message: `Too many login attempts. Please try again after ${retryAfter} seconds.`,
    });
  }
};

module.exports = { rateLimitMiddleware, authRateLimitMiddleware };
