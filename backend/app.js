const express = require("express");
const cors    = require("cors");
const helmet  = require("helmet");
const morgan  = require("morgan");
const { apiLimiter }                   = require("./middleware/rateLimiter");
const { notFound, errorHandler }       = require("./middleware/errorMiddleware");

const authRoutes          = require("./routes/authRoutes");
const roomRoutes          = require("./routes/roomRoutes");
const messageRoutes       = require("./routes/messageRoutes");
const adminRoutes         = require("./routes/adminRoutes");
const fileRoutes          = require("./routes/fileRoutes");
const userRoutes          = require("./routes/userRoutes");
const callRoutes          = require("./routes/callRoutes");
const friendRoutes        = require("./routes/friendRoutes");
const aiRoutes            = require("./routes/aiRoutes");            // ← AI features
const gamificationRoutes  = require("./routes/gamificationRoutes");  // ← Gamification
const pollRoutes          = require("./routes/pollRoutes");          // ← Polls
const profileRoutes       = require("./routes/profileRoutes");       // ← Extended profile

const path = require("path");
const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin:      [process.env.CLIENT_URL || "http://localhost:3000"],
  credentials: true,
  methods:     ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
}));

// Serve static uploads
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.use("/api", apiLimiter);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use("/api/auth",          authRoutes);
app.use("/api/rooms",         roomRoutes);
app.use("/api/messages",      messageRoutes);
app.use("/api/admin",         adminRoutes);
app.use("/api/files",         fileRoutes);
app.use("/api/users",         userRoutes);
app.use("/api/calls",         callRoutes);
app.use("/api/friends",       friendRoutes);
app.use("/api/ai",            aiRoutes);
app.use("/api/gamification",  gamificationRoutes);
app.use("/api/polls",         pollRoutes);
app.use("/api/profile",       profileRoutes);

app.get("/api/health", (_req, res) => res.json({ status: "ok", ts: new Date() }));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
