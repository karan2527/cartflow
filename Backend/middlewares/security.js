const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Browser apps allowed to call this API. Set CORS_ORIGINS in production
// (comma-separated), e.g. https://shop.example.com,https://admin.example.com
const DEFAULT_DEV_ORIGINS = ["http://localhost:3000", "http://localhost:3001"];
const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const origins = allowedOrigins.length ? allowedOrigins : DEFAULT_DEV_ORIGINS;

const corsMiddleware = cors({
  // Requests with no Origin header (server-to-server like the Razorpay webhook,
  // curl, health checks) aren't subject to CORS, so they pass. A browser on any
  // other site gets no Access-Control-Allow-Origin header and is blocked by the browser.
  origin: (origin, callback) => callback(null, !origin || origins.includes(origin)),
  credentials: true, // the refresh token is an httpOnly cookie
});

// Sets safe HTTP headers (no sniffing, no framing, no X-Powered-By, etc.).
// The API serves JSON only, so cross-origin resource loading is allowed for
// images and files the frontends may fetch.
const helmetMiddleware = helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } });

const limiterResponse = (message) => (req, res) =>
  res.status(429).json({ status: "fail", message });

// Generous limit for the whole API: stops floods and scraping, not normal use.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.API_RATE_LIMIT) || 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: limiterResponse("Too many requests, please try again later."),
});

// Strict limit for login, register and password reset: makes password
// guessing (brute force) and reset-email spam impractical.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: limiterResponse("Too many attempts, please try again in 15 minutes."),
});

module.exports = { corsMiddleware, helmetMiddleware, apiLimiter, authLimiter, origins };
