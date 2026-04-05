const jwt = require("jsonwebtoken");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const eventBus = require("../utils/eventBus");

// ── Normalise User → frontend shape ───────────────────────────────────────────
const normaliseUser = (u) => ({
  _id:          u._id,
  username:     u.username,
  email:        u.email,
  avatar:       u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.username)}`,
  role:         u.role || "user",
  isOnline:     u.isOnline || false,
  onlineStatus: u.isOnline || false,
  lastSeen:     u.lastSeen,
  moodTheme:    u.moodTheme || "classic",
});

// ── Register   POST /api/auth/register ────────────────────────────────────────
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const userExists = await User.findOne({ 
      $or: [
        { email: email.toLowerCase().trim() },
        { username: username.trim() }
      ] 
    });

    if (userExists) {
      return res.status(400).json({ error: "User already exists" });
    }

    const user = await User.create({
      username: username.trim(),
      email:    email.toLowerCase().trim(),
      password,
      avatar:   `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username.trim())}`,
    });

    if (user) {
      eventBus.emit("admin:event", {
        type:    "register",
        message: `New user: ${username.trim()}`,
        at:      new Date(),
      });

      // For Mongo migration, we auto-login or just send success
      return res.status(201).json({
        user:  normaliseUser(user),
        token: generateToken(user._id),
      });
    } else {
      return res.status(400).json({ error: "Invalid user data" });
    }
  } catch (err) {
    console.error("❌ Registration error detailed:", err);
    if (err.name === 'ValidationError') {
       return res.status(400).json({ error: Object.values(err.errors).map(val => val.message)[0] });
    }
    return res.status(500).json({ error: "Registration failed: " + err.message });
  }
};

// ── Login   POST /api/auth/login ──────────────────────────────────────────────
const authUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (user && (await user.matchPassword(password))) {
      user.isOnline = true;
      user.lastSeen = Date.now();
      await user.save();

      eventBus.emit("admin:event", {
        type:    "login",
        message: `${user.username} logged in`,
        at:      new Date(),
      });

      return res.json({
        user:  normaliseUser(user),
        token: generateToken(user._id),
      });
    } else {
      return res.status(401).json({ error: "Invalid email or password" });
    }
  } catch (err) {
    console.error("authUser:", err.message);
    return res.status(500).json({ error: "Login failed" });
  }
};

// ── Me   GET /api/auth/me ─────────────────────────────────────────────────────
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user) {
      return res.json({ user: normaliseUser(user) });
    } else {
      return res.status(404).json({ error: "User not found" });
    }
  } catch (err) {
    console.error("getUserProfile:", err.message);
    return res.status(500).json({ error: "Failed to get profile" });
  }
};

// ── Logout   POST /api/auth/logout ────────────────────────────────────────────
const logoutUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user) {
      user.isOnline = false;
      user.lastSeen = Date.now();
      await user.save();

      eventBus.emit("admin:event", {
        type:    "logout",
        message: `${user.username} logged out`,
        at:      new Date(),
      });
    }
    return res.json({ message: "Logged out" });
  } catch (err) {
    return res.json({ message: "Logged out" });
  }
};

module.exports = { registerUser, authUser, getUserProfile, logoutUser };
