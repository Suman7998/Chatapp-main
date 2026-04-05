const User = require("../models/User");
const Achievement = require("../models/Achievement");
const Message = require("../models/Message");

// GET /api/profile/me
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "Profile not found" });

    const achievements = await Achievement.find({ user: req.user.id }).sort({ unlockedAt: -1 }).lean();
    return res.json({ profile: normaliseProfile(user, achievements || []) });
  } catch (err) {
    console.error("getMyProfile:", err.message);
    return res.status(500).json({ error: "Failed to fetch profile" });
  }
};

// PATCH /api/profile/me
const updateMyProfile = async (req, res) => {
  try {
    const { bio, anonymousMode, anonymousName, mood, avatar, username } = req.body;

    const updates = {};
    if (bio           !== undefined) updates.bio           = bio;
    if (anonymousMode !== undefined) updates.anonymousMode = Boolean(anonymousMode);
    if (anonymousName !== undefined) updates.anonymousName = anonymousName;
    if (mood          !== undefined) updates.mood          = mood;
    if (avatar        !== undefined) updates.avatar        = avatar;
    if (username      !== undefined && username.trim()) updates.username = username.trim();

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).lean();
    if (!user) return res.status(404).json({ error: "Profile not found" });

    return res.json({ profile: normaliseProfile(user) });
  } catch (err) {
    console.error("updateMyProfile:", err.message);
    return res.status(500).json({ error: "Failed to update profile" });
  }
};

// GET /api/profile/:userId
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).lean();
    if (!user) return res.status(404).json({ error: "Profile not found" });

    const achievements = await Achievement.find({ user: req.params.userId }).lean();
    return res.json({ profile: normaliseProfile(user, achievements || []) });
  } catch (err) {
    console.error("getUserProfile:", err.message);
    return res.status(500).json({ error: "Failed to fetch profile" });
  }
};

// POST /api/profile/reputation
const giveReputation = async (req, res) => {
  try {
    const { targetUserId, delta } = req.body;
    if (!targetUserId) return res.status(400).json({ error: "targetUserId required" });
    if (String(targetUserId) === String(req.user.id)) return res.status(400).json({ error: "Cannot rate yourself" });

    const d = delta > 0 ? 1 : -1;
    const user = await User.findById(targetUserId);
    if (!user) return res.status(404).json({ error: "Target user not found" });

    user.reputationScore = Math.max(0, (user.reputationScore || 0) + d);
    await user.save();

    return res.json({ reputationScore: user.reputationScore });
  } catch (err) {
    console.error("giveReputation:", err.message);
    return res.status(500).json({ error: "Failed to update reputation" });
  }
};

// PATCH /api/profile/self-destruct
const setSelfDestruct = async (req, res) => {
  try {
    const { messageId, destroyAfterSeconds } = req.body;
    if (!messageId) return res.status(400).json({ error: "messageId required" });

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ error: "Message not found" });
    if (String(msg.sender) !== String(req.user.id)) return res.status(403).json({ error: "Not authorized" });

    if (destroyAfterSeconds) {
       msg.selfDestruct = destroyAfterSeconds;
       msg.expiresAt = new Date(Date.now() + destroyAfterSeconds * 1000);
    } else {
       msg.selfDestruct = null;
       msg.expiresAt = null;
    }
    await msg.save();

    return res.json({ message: "Self-destruct set", expiresAt: msg.expiresAt });
  } catch (err) {
    console.error("setSelfDestruct:", err.message);
    return res.status(500).json({ error: "Failed to set self-destruct" });
  }
};

function normaliseProfile(p, achievements = []) {
  return {
    _id:             p._id,
    username:        p.username,
    email:           p.email,
    avatar:          p.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(p.username || "")}`,
    role:            p.role || "user",
    isOnline:        p.isOnline || false,
    lastSeen:        p.lastSeen,
    createdAt:       p.createdAt,
    bio:             p.bio || "",
    anonymousMode:   p.anonymousMode || false,
    anonymousName:   p.anonymousName || "",
    mood:            p.mood || "neutral",
    xpPoints:        p.xpPoints || 0,
    level:           p.level || 1,
    reputationScore: p.reputationScore || 0,
    badges:          p.badges || [],
    achievements,
  };
}

module.exports = { getMyProfile, updateMyProfile, getUserProfile, giveReputation, setSelfDestruct };
