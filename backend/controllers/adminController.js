const User = require("../models/User");
const Room = require("../models/Room");
const Message = require("../models/Message");
const Call = require("../models/Call");

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
const getStats = async (req, res) => {
  try {
    const [userCount, roomCount, messageCount, onlineCount] = await Promise.all([
      User.countDocuments(),
      Room.countDocuments(),
      Message.countDocuments({ deleted: false }),
      User.countDocuments({ isOnline: true }),
    ]);

    return res.json({
      totalUsers:    userCount,
      totalRooms:    roomCount,
      totalMessages: messageCount,
      onlineUsers:   onlineCount,
    });
  } catch (err) {
    console.error("getStats:", err.message);
    return res.status(500).json({ error: "Failed to fetch stats" });
  }
};

// ── GET /api/admin/users ──────────────────────────────────────────────────────
const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 }).lean();
    return res.json({
      users: users.map((u) => ({
        _id:       u._id,
        username:  u.username,
        email:     u.email,
        avatar:    u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.username)}`,
        isOnline:  u.isOnline,
        lastSeen:  u.lastSeen,
        role:      u.role,
        createdAt: u.createdAt,
      })),
    });
  } catch (err) {
    console.error("getUsers:", err.message);
    return res.status(500).json({ error: "Failed to fetch users" });
  }
};

// ── GET /api/admin/rooms ──────────────────────────────────────────────────────
const getRooms = async (req, res) => {
  try {
    const rooms = await Room.find({})
      .populate("createdBy", "username")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      rooms: rooms.map((r) => ({
        _id:         r._id,
        name:        r.isGroup ? r.name : "DM Room",
        description: r.description,
        isPrivate:   r.isPrivate,
        isGroup:     r.isGroup,
        inviteCode:  r.inviteCode,
        createdBy:   r.createdBy ? { _id: r.createdBy._id, username: r.createdBy.username } : null,
        memberCount: r.members?.length || 0,
        createdAt:   r.createdAt,
      })),
    });
  } catch (err) {
    console.error("adminGetRooms:", err.message);
    return res.status(500).json({ error: "Failed to fetch rooms" });
  }
};

// ── GET /api/admin/calls ──────────────────────────────────────────────────────
const getCalls = async (req, res) => {
  try {
    const calls = await Call.find({})
      .populate("callerId", "username avatar")
      .populate("receiverId", "username avatar")
      .sort({ startedAt: -1 })
      .limit(100)
      .lean();

    return res.json({
      calls: calls.map((c) => ({
        _id:       c._id,
        callType:  c.callType,
        status:    c.status,
        startedAt: c.startedAt,
        endedAt:   c.endedAt,
        caller:    c.callerId  ? { _id: c.callerId._id,   username: c.callerId.username,   avatar: c.callerId.avatar }  : null,
        receiver:  c.receiverId ? { _id: c.receiverId._id, username: c.receiverId.username, avatar: c.receiverId.avatar } : null,
      })),
    });
  } catch (err) {
    console.error("adminGetCalls:", err.message);
    return res.status(500).json({ error: "Failed to fetch calls" });
  }
};

// ── DELETE /api/admin/users/:id ───────────────────────────────────────────────
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) return res.status(400).json({ error: "Cannot delete yourself" });
    
    await User.findByIdAndDelete(id);
    // Cascade cleanup
    await Promise.all([
      Message.deleteMany({ sender: id }),
      Room.updateMany({ members: id }, { $pull: { members: id } }),
      Call.deleteMany({ $or: [{ callerId: id }, { receiverId: id }] })
    ]);

    return res.json({ message: "User deleted" });
  } catch (err) {
    console.error("deleteUser:", err.message);
    return res.status(500).json({ error: "Failed to delete user" });
  }
};

// ── DELETE /api/admin/rooms/:id ───────────────────────────────────────────────
const deleteRoom = async (req, res) => {
  try {
    await Room.findByIdAndDelete(req.params.id);
    await Message.deleteMany({ room: req.params.id });
    return res.json({ message: "Room deleted" });
  } catch (err) {
    console.error("deleteRoom:", err.message);
    return res.status(500).json({ error: "Failed to delete room" });
  }
};

module.exports = { getStats, getUsers, getRooms, getCalls, deleteUser, deleteRoom };
