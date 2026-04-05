const User = require("../models/User");
const Achievement = require("../models/Achievement");
const Message = require("../models/Message");

// XP values for different events
const XP_TABLE = {
  message_sent:    2,
  reaction_given:  1,
  file_shared:     5,
  room_created:   10,
  room_joined:     3,
  call_made:      15,
  login_streak:    5,
  daily_active:    8,
  friend_added:    5,
};

// Badge definitions
const BADGE_DEFINITIONS = [
  { id: "first_message", name: "First Message", desc: "Sent your first message", icon: "💬", xpThreshold: null, msgThreshold: 1 },
  { id: "chatterbox",    name: "Chatterbox",    desc: "Sent 50 messages",        icon: "🗨️",  xpThreshold: null, msgThreshold: 50 },
  { id: "conversationalist", name: "Conversationalist", desc: "Sent 200 messages", icon: "🎙️", xpThreshold: null, msgThreshold: 200 },
  { id: "xp_100",        name: "Rising Star",   desc: "Earned 100 XP",          icon: "⭐",  xpThreshold: 100 },
  { id: "xp_500",        name: "Power User",    desc: "Earned 500 XP",          icon: "🌟",  xpThreshold: 500 },
  { id: "xp_2000",       name: "Legend",        desc: "Earned 2000 XP",         icon: "🏆",  xpThreshold: 2000 },
  { id: "social",        name: "Social Butterfly", desc: "Made 5 friends",      icon: "🦋",  friendThreshold: 5 },
];

async function awardXP(userId, eventType) {
  const gained = XP_TABLE[eventType] || 1;
  try {
    const user = await User.findById(userId);
    if (!user) return null;

    user.xpPoints = (user.xpPoints || 0) + gained;
    user.level = Math.floor(user.xpPoints / 100) + 1;
    await user.save();

    // Check for badge unlocks
    await checkBadges(user, user.xpPoints);

    return { xp: gained, totalXP: user.xpPoints, level: user.level };
  } catch (err) {
    console.error("awardXP:", err.message);
    return null;
  }
}

async function checkBadges(user, totalXP) {
  try {
    const existing = await Achievement.find({ user: user._id }).select("name").lean();
    const existingNames = new Set(existing.map(a => a.name));

    const toUnlock = BADGE_DEFINITIONS.filter(b => {
      if (existingNames.has(b.id)) return false;
      if (b.xpThreshold && totalXP >= b.xpThreshold) return true;
      // Note: msgThreshold checks require separate queries, skipped here for performance in awardXP
      return false;
    });

    if (toUnlock.length > 0) {
      const inserts = toUnlock.map(b => ({
        user:        user._id,
        name:        b.id,
        description: b.desc,
        icon:        b.icon
      }));
      await Achievement.insertMany(inserts);

      toUnlock.forEach(b => {
        user.badges.push({ id: b.id, name: b.name, icon: b.icon });
      });
      await user.save();
    }
  } catch (err) { console.error("checkBadges:", err.message); }
}

const getLeaderboard = async (req, res) => {
  try {
    const users = await User.find({})
      .select("username avatar xpPoints level reputationScore badges")
      .sort({ xpPoints: -1 })
      .limit(20)
      .lean();

    return res.json({
      leaderboard: users.map((u, idx) => ({
        rank:           idx + 1,
        _id:            u._id,
        username:       u.username,
        avatar:         u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.username)}`,
        xpPoints:       u.xpPoints || 0,
        level:          u.level || 1,
        reputationScore:u.reputationScore || 0,
        badges:         u.badges || [],
      }))
    });
  } catch (err) {
    console.error("getLeaderboard:", err.message);
    return res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
};

const getMyStats = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    const achievements = await Achievement.find({ user: req.user.id }).sort({ unlockedAt: -1 }).lean();
    const msgCount = await Message.countDocuments({ sender: req.user.id, deleted: false });

    return res.json({
      xpPoints:       user.xpPoints || 0,
      level:          user.level || 1,
      reputationScore:user.reputationScore || 0,
      badges:         user.badges || [],
      achievements:   achievements.map(a => ({ ...a, _id: a._id })),
      messagesSent:   msgCount,
      nextLevelXP:    (user.level || 1) * 100,
    });
  } catch (err) {
    console.error("getMyStats:", err.message);
    return res.status(500).json({ error: "Failed to fetch stats" });
  }
};

const awardXPRoute = async (req, res) => {
  try {
    const { eventType } = req.body;
    if (!eventType) return res.status(400).json({ error: "eventType is required" });
    const result = await awardXP(req.user.id, eventType);
    return res.json(result || { message: "XP awarded" });
  } catch (err) {
    console.error("awardXPRoute:", err.message);
    return res.status(500).json({ error: "Failed to award XP" });
  }
};

module.exports = { getLeaderboard, getMyStats, awardXPRoute, awardXP };
