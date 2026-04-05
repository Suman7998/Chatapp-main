const rateLimit = require("express-rate-limit");

const apiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes (reduced window)
  max: 1000, // Increased limit for real-time app
  message: { error: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 50, // Allow more attempts for development and login/logout cycles
  message: { error: "Too many login attempts, please try again later." },
});

module.exports = { apiLimiter, authLimiter };
