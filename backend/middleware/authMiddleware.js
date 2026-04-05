const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Not authorized — no token" });
    }

    const token   = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Using User model for MongoDB
    const user = await User.findById(decoded.id).select("-password").lean();

    if (!user) {
       return res.status(401).json({ error: "User no longer exists" });
    }

    // Mapping _id → id for codebase consistency if needed?
    // Let's stick with user.id or just keep the object as is.
    req.user = { ...user, id: String(user._id) };
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") return res.status(401).json({ error: "Token expired" });
    return res.status(401).json({ error: "Not authorized" });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

module.exports = { protect, adminOnly };
