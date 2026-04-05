const Message = require("../models/Message");
const User = require("../models/User");

const normaliseMsg = (m) => {
  if (!m) return null;
  return {
    _id:         m._id,
    roomId:      m.room,
    content:     m.content,
    fileUrl:     m.fileUrl,
    messageType: m.messageType,
    edited:      m.edited || false,
    deleted:     m.deleted || false,
    isDeleted:   m.deleted || false,
    createdAt:   m.createdAt,
    sentiment:   m.sentiment   || "neutral",
    isFlagged:   m.isFlagged || false,
    selfDestructAt: m.expiresAt || null,
    sender: m.sender ? {
      _id:      m.sender._id,
      username: m.sender.username,
      avatar:   m.sender.avatar,
    } : null,
    replyTo: m.replyTo ? {
      _id:     m.replyTo._id,
      content: m.replyTo.deleted ? "This message was deleted" : m.replyTo.content,
      sender:  m.replyTo.sender ? { _id: m.replyTo.sender._id, username: m.replyTo.sender.username } : null,
    } : null,
    reactions: groupReactions(m.reactions || []),
  };
};

const groupReactions = (reactions) => {
  const map = {};
  for (const r of reactions) {
    const eid = r.emoji;
    if (!map[eid]) map[eid] = { emoji: eid, count: 0, users: [] };
    map[eid].count++;
    map[eid].users.push(String(r.user));
  }
  return Object.values(map);
};

const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { limit = 50, before } = req.query;
    const lim = Math.min(parseInt(limit, 10) || 50, 100);

    const filter = { room: roomId };
    if (before) filter.createdAt = { $lt: new Date(before) };

    const raw = await Message.find(filter)
      .populate("sender", "username avatar")
      .populate({
        path: "replyTo",
        select: "content deleted sender",
        populate: { path: "sender", select: "username" }
      })
      .sort({ createdAt: -1 })
      .limit(lim)
      .lean();

    const messages = raw.reverse().map(normaliseMsg);
    return res.json({ messages, hasMore: raw.length === lim });
  } catch (err) {
    console.error("getMessages:", err.message);
    return res.status(500).json({ error: "Failed to fetch messages" });
  }
};

const editMessage = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Content required" });

    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ error: "Message not found" });
    if (String(msg.sender) !== String(req.user.id)) return res.status(403).json({ error: "Not authorized" });

    msg.content = content.trim();
    msg.edited = true;
    await msg.save();

    const full = await Message.findById(msg._id).populate("sender", "username avatar").populate("replyTo").lean();
    return res.json({ message: normaliseMsg(full) });
  } catch (err) {
    console.error("editMessage:", err.message);
    return res.status(500).json({ error: "Failed to edit message" });
  }
};

const deleteMessage = async (req, res) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ error: "Message not found" });
    if (String(msg.sender) !== String(req.user.id)) return res.status(403).json({ error: "Not authorized" });

    msg.deleted = true;
    msg.content = "This message was deleted";
    await msg.save();

    return res.json({ messageId: req.params.id });
  } catch (err) {
    console.error("deleteMessage:", err.message);
    return res.status(500).json({ error: "Failed to delete message" });
  }
};

module.exports = { getMessages, editMessage, deleteMessage, normaliseMsg, groupReactions };
