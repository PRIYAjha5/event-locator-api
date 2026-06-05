// server.js
// Main entry point for the Event Locator API
// This file sets up Express, connects to MongoDB, and starts the server

// ─── LOAD ENVIRONMENT VARIABLES ──────────────────────────────────────────────
// Must be called first before any other module accesses process.env
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

// Local imports
const connectDB = require("./config/db");
const { errorHandler, notFound } = require("./middleware/errorMiddleware");

// Import all route files
const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const registrationRoutes = require("./routes/registrationRoutes");
const adminRoutes = require("./routes/adminRoutes");

// ─── CONNECT TO MONGODB ───────────────────────────────────────────────────────
connectDB();

// ─── INITIALIZE EXPRESS APP ───────────────────────────────────────────────────
const app = express();

// ─── GLOBAL MIDDLEWARE ────────────────────────────────────────────────────────

// 1. Helmet: Sets various HTTP security headers to protect the app
//    e.g., prevents clickjacking, XSS attacks, sniffing, etc.
app.use(helmet());

// 2. CORS: Cross-Origin Resource Sharing
//    Allows frontend apps (React, etc.) to talk to this API
app.use(
  cors({
    origin: process.env.CLIENT_URL || "*", // Allow all origins in development
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 3. Morgan: HTTP request logger
//    Logs every incoming request: method, url, status, response time
//    'dev' format = colored concise output (good for development)
//    Use 'combined' in production for detailed Apache-style logs
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

// 4. Body Parser: Parse incoming JSON request bodies
//    Makes req.body available in controllers
app.use(express.json({ limit: "10mb" })); // Limit: prevent large payload attacks

// 5. URL Encoded: Parse form data (application/x-www-form-urlencoded)
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ─── ROOT HEALTH CHECK ROUTE ──────────────────────────────────────────────────
// Useful for checking if the server is running (also used by Render/deployment)
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "🎉 Event Locator API is running!",
    version: "1.0.0",
    docs: "See README.md for API documentation",
    endpoints: {
      auth: "/api/auth",
      events: "/api/events",
      registrations: "/api/registrations",
      admin: "/api/admin",
    },
  });
});

// ─── API ROUTES ───────────────────────────────────────────────────────────────
// All routes are prefixed with /api for versioning and clarity

// Authentication routes (register, login, profile)
app.use("/api/auth", authRoutes);

// Event routes (CRUD + search/filter)
app.use("/api/events", eventRoutes);

// Registration routes (register/cancel for events)
app.use("/api/registrations", registrationRoutes);

// Admin routes (user/event management)
app.use("/api/admin", adminRoutes);

// ─── ERROR HANDLING MIDDLEWARE ────────────────────────────────────────────────
// These must come AFTER all routes

// Handle 404 - route not found
app.use(notFound);

// Global error handler - catches all errors thrown in controllers
app.use(errorHandler);

// ─── START SERVER ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("\n=============================================");
  console.log(`🚀 Server running in ${process.env.NODE_ENV || "development"} mode`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`📡 API: http://localhost:${PORT}/api`);
  console.log("=============================================\n");
});

// Handle unhandled promise rejections (e.g., DB connection failures after startup)
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Promise Rejection: ${err.message}`);
  // Gracefully shut down the server
  process.exit(1);
});
