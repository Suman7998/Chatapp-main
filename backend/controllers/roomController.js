const Room = require("../models/Room");
const User = require("../models/User");
const Message = require("../models/Message");
const eventBus = require("../utils/eventBus");
const { areFriends } = require("./friendController");

const normaliseRoom = (r) => ({
  _id:         r._id,
  name:        r.name || null,
  description: r.description || "",
  isPrivate:   r.isPrivate,
  isGroup:     r.isGroup,
  inviteCode:  r.inviteCode || null,
  createdBy:   r.createdBy ? { _id: r.createdBy._id, username: r.createdBy.username, avatar: r.createdBy.avatar } : null,
  members:     (r.members || []).map((m) => ({
    _id:          m._id,
    username:     m.username,
    avatar:       m.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.username || "")}`,
    isOnline:     m.isOnline || false,
    onlineStatus: m.isOnline || false,
    lastSeen:     m.lastSeen,
    role:         m.role || "user",
  })),
  createdAt:   r.createdAt,
});

const createRoom = async (req, res) => {
  try {
    const { name, description, isPrivate, type, inviteUsernames } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: "Room name is required" });

    const privateRoom = isPrivate === true || type === "private";
    const inviteCode  = privateRoom ? Math.random().toString(36).substring(2, 10).toUpperCase() : null;

    const inviteList = Array.isArray(inviteUsernames)
      ? inviteUsernames.map((u) => String(u || "").trim()).filter(Boolean)
      : [];
    if (inviteList.length > 2) return res.status(400).json({ error: "Max 2 invite usernames" });

    const roomData = {
      name:        name.trim(),
      description: description?.trim() || "",
      isPrivate:   privateRoom,
      isGroup:     true,
      createdBy:   req.user.id,
      members:     [req.user.id]
    };
    if (inviteCode) roomData.inviteCode = inviteCode;

    const room = await Room.create(roomData);

    if (inviteList.length > 0) {
      const invitedUsers = await User.find({ username: { $in: inviteList }, _id: { $ne: req.user.id } }).select("_id username");
      const invitedIds = invitedUsers.map(u => u._id).slice(0, 2);

      for (const invitee of invitedUsers) {
        const dmRoom = await getOrCreateDMInternal(req.user.id, invitee._id);
        const content = `👋 Hi! I've created a room "${name.trim()}" and I'd love for you to join! Room ID: ${room._id} ${privateRoom ? `| Invite Code: ${inviteCode}` : ""}`;
        
        await Message.create({ room: dmRoom._id, sender: req.user.id, content, messageType: "text" });
        eventBus.emit("room:invited", { 
          userId: invitee._id, 
          room: { _id: room._id, name: room.name, createdBy: req.user.username, inviteCode } 
        });
      }
    }

    const full = await Room.findById(room._id).populate("createdBy", "username avatar").populate("members");
    eventBus.emit("admin:event", { type: "room_created", message: `${req.user.username} created room: ${name.trim()}`, at: new Date() });
    return res.status(201).json({ room: normaliseRoom(full) });
  } catch (err) {
    console.error("createRoom:", err);
    const msg = err?.code === 11000
      ? "Room invite code collision. Please try again."
      : (err?.message || "Failed to create room");
    return res.status(500).json({ error: msg });
  }
};

const getOrCreateDMInternal = async (userId1, userId2) => {
  const dmRoom = await Room.findOne({ isGroup: false, members: { $all: [userId1, userId2], $size: 2 } });
  if (dmRoom) return dmRoom;
  
  const room = await Room.create({
    name:        "Direct Message",
    isPrivate:   true,
    isGroup:     false,
    createdBy:   userId1,
    members:     [userId1, userId2]
  });
  return room;
};

const createOrFindDM = async (req, res) => {
  try {
    const { targetUserId } = req.body;
    if (!targetUserId) return res.status(400).json({ error: "targetUserId is required" });
    if (String(targetUserId) === String(req.user.id)) return res.status(400).json({ error: "Cannot create DM with yourself" });

    const friends = await areFriends(req.user.id, targetUserId);
    if (!friends) return res.status(403).json({ error: "You can only message users after becoming friends" });

    const room = await getOrCreateDMInternal(req.user.id, targetUserId);
    const full = await Room.findById(room._id).populate("createdBy", "username avatar").populate("members");
    return res.json({ room: normaliseRoom(full) });
  } catch (err) {
    console.error("createOrFindDM:", err.message);
    return res.status(500).json({ error: "Failed to create DM" });
  }
};

const getRooms = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { isPrivate: false, isGroup: true };
    if (search) filter.name = { $regex: search, $options: "i" };

    const rooms = await Room.find(filter).populate("createdBy", "username avatar").populate("members").sort({ createdAt: -1 });
    return res.json({ rooms: (rooms || []).map(normaliseRoom) });
  } catch (err) { console.error("getRooms:", err.message); return res.status(500).json({ error: "Failed to fetch rooms" }); }
};

const getMyRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ members: req.user.id }).populate("createdBy", "username avatar").populate("members").sort({ createdAt: -1 });
    return res.json({ rooms: (rooms || []).map(normaliseRoom) });
  } catch (err) { console.error("getMyRooms:", err.message); return res.status(500).json({ error: "Failed to fetch your rooms" }); }
};

const joinRoom = async (req, res) => {
  try {
    const { roomId }    = req.params;
    const { inviteCode } = req.body;
    const room = await Room.findById(roomId).populate("members");
    if (!room) return res.status(404).json({ error: "Room not found" });

    if (room.isGroup && (room.members?.length || 0) >= 3) {
       // Check if already a member
       if (!room.members.map(m=>String(m._id)).includes(String(req.user.id))) {
          return res.status(400).json({ error: "Room is full (max 3 users)" });
       }
    }

    if (room.isPrivate && room.isGroup) {
      if (!inviteCode || room.inviteCode !== inviteCode.trim().toUpperCase()) return res.status(401).json({ error: "Invalid invite code" });
    }

    if (!room.members.map(m => String(m._id)).includes(String(req.user.id))) {
      room.members.push(req.user.id);
      await room.save();
      eventBus.emit("admin:event", { type: "room_join", message: `${req.user.username} joined room: ${room.name}`, at: new Date() });
    }

    const full = await Room.findById(roomId).populate("createdBy", "username avatar").populate("members");
    return res.json({ room: normaliseRoom(full) });
  } catch (err) { console.error("joinRoom:", err.message); return res.status(500).json({ error: "Failed to join room" }); }
};

const joinByInviteCode = async (req, res) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode?.trim()) return res.status(400).json({ error: "Invite code is required" });
    const room = await Room.findOne({ inviteCode: inviteCode.trim().toUpperCase() });
    if (!room) return res.status(404).json({ error: "Invalid invite code" });

    if (!room.members.map(m => String(m)).includes(String(req.user.id))) {
      room.members.push(req.user.id);
      await room.save();
    }
    const full = await Room.findById(room._id).populate("createdBy", "username avatar").populate("members");
    return res.json({ room: normaliseRoom(full) });
  } catch (err) { console.error("joinByInviteCode:", err.message); return res.status(500).json({ error: "Failed to join room" }); }
};

const leaveRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.roomId);
    if (!room) return res.status(404).json({ error: "Room not found" });
    room.members = room.members.filter(m => String(m) !== String(req.user.id));
    await room.save();
    return res.json({ message: "Left the room" });
  } catch (err) { console.error("leaveRoom:", err.message); return res.status(500).json({ error: "Failed to leave room" }); }
};

const getRoomById = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id).populate("createdBy", "username avatar").populate("members");
    if (!room) return res.status(404).json({ error: "Room not found" });
    return res.json({ room: normaliseRoom(room) });
  } catch (err) { console.error("getRoomById:", err.message); return res.status(500).json({ error: "Failed to fetch room" }); }
};

module.exports = { createRoom, createOrFindDM, getRooms, getMyRooms, joinRoom, joinByInviteCode, leaveRoom, getRoomById };
