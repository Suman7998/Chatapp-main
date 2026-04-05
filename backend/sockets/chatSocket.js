const User = require("../models/User");
const Room = require("../models/Room");
const Message = require("../models/Message");
const Call = require("../models/Call");
const eventBus = require("../utils/eventBus");
const { normaliseMsg, groupReactions } = require("../controllers/messageController");
const { detectSentiment, isSpam }      = require("../controllers/aiController");
const { awardXP }                      = require("../controllers/gamificationController");

// ── Global state ──────────────────────────────────────────────────────────────
const connectedUsers = new Map(); // userId (string) → socketId
const typingState    = new Map(); // roomId → Set of usernames
const ADMIN_ROOM     = "admin:dashboard";

const chatSocket = (io) => {

  // ── Listen to internal eventBus ────────────────────────────────────────────
  eventBus.on("admin:event", (event) => {
    io.to(ADMIN_ROOM).emit("admin:activity", event);
  });

  eventBus.on("room:invited", ({ userId, room }) => {
    try {
      if (!userId || !room) return;
      const receiverSocket = connectedUsers.get(String(userId));
      if (receiverSocket) io.to(receiverSocket).emit("room:invited", { room });
    } catch (err) {
      console.error("room:invited:", err.message);
    }
  });

  io.on("connection", (socket) => {
    console.log("🔌 Socket connected:", socket.id);

    // ── 1. User comes online ─────────────────────────────────────────────────
    socket.on("userOnline", async (userId) => {
      try {
        socket.userId = String(userId); // Store on socket for fast retrieval
        connectedUsers.set(socket.userId, socket.id);
        
        await User.findByIdAndUpdate(userId, { 
          isOnline: true, 
          lastSeen: Date.now() 
        });

        socket.join(`user:${userId}`);
        console.log(`👤 User Online: ${userId} (Joined private signaling tunnel)`);

        io.emit("user:status", { userId, isOnline: true });
        io.to(ADMIN_ROOM).emit("admin:activity", {
          type: "online", userId,
          message: `User came online`,
          at: new Date(),
        });
      } catch (err) { console.error("userOnline:", err.message); }
    });

    // ── 2. Admin joins dashboard ─────────────────────────────────────────────
    socket.on("admin:join", () => socket.join(ADMIN_ROOM));

    // ── 3. Room join / leave ─────────────────────────────────────────────────
    socket.on("room:join",  ({ roomId }) => { if (roomId) socket.join(roomId); });
    socket.on("room:leave", ({ roomId }) => { if (roomId) socket.leave(roomId); });

    // ── 4. Send message ──────────────────────────────────────────────────────
    socket.on("message:send", async ({ roomId, content, replyTo, fileUrl, messageType }) => {
      try {
        if (!roomId || (!content?.trim() && !fileUrl)) return;
        const senderId = getSenderIdFromSocket(socket.id, connectedUsers);
        if (!senderId) return;

        const replyToId = replyTo && typeof replyTo === "object"
          ? (replyTo._id || replyTo.id || null)
          : (replyTo || null);

        const msg = await Message.create({
          room:        roomId,
          sender:      senderId,
          content:      content?.trim() || "",
          fileUrl:     fileUrl   || null,
          messageType: messageType || "text",
          replyTo:     replyToId,
        });

        // ── AI: detect sentiment + spam, update DB ─────────────────────────
        try {
          const sentiment = detectSentiment(content || "");
          const spam      = isSpam(content || "");
          msg.sentiment = sentiment;
          if (spam) msg.isFlagged = true;
          await msg.save();
        } catch (_) {/* non-critical */}

        // ── Gamification: award XP for sending message ──────────────────────
        try { await awardXP(senderId, "message_sent"); } catch (_) {}

        const full = await Message.findById(msg._id)
          .populate("sender", "username avatar")
          .populate({
            path: "replyTo",
            select: "content deleted sender",
            populate: { path: "sender", select: "username" }
          })
          .lean();

        const enriched = normaliseMsg(full);
        
        // Find room to get all members for global notification
        const roomObj = await Room.findById(roomId).select("members");
        if (roomObj?.members) {
          roomObj.members.forEach(memberId => {
            io.to(`user:${memberId}`).emit("message:new", { message: enriched });
          });
        } else {
          // Fallback if members list unavailable
          io.to(roomId).emit("message:new", { message: enriched });
        }
        
        io.to(ADMIN_ROOM).emit("admin:activity", {
          type: "message",
          message: `${full.sender?.username || "User"} sent a message`,
          at: new Date(),
        });
      } catch (err) { console.error("message:send:", err.message); }
    });

    // ── 5. Typing ────────────────────────────────────────────────────────────
    socket.on("typing:start", async ({ roomId }) => {
      try {
        const user = await getUserFromSocket(socket.id, connectedUsers);
        if (!user || !roomId) return;
        if (!typingState.has(roomId)) typingState.set(roomId, new Set());
        typingState.get(roomId).add(user.username);
        socket.to(roomId).emit("typing:update", { roomId, users: [...typingState.get(roomId)] });
      } catch (err) { console.error("typing:start:", err.message); }
    });

    socket.on("typing:stop", async ({ roomId }) => {
      try {
        const user = await getUserFromSocket(socket.id, connectedUsers);
        if (!user || !roomId) return;
        typingState.get(roomId)?.delete(user.username);
        socket.to(roomId).emit("typing:update", { roomId, users: [...(typingState.get(roomId) || [])] });
      } catch (err) { console.error("typing:stop:", err.message); }
    });

    // ── 6. Edit message ──────────────────────────────────────────────────────
    socket.on("message:edit", async ({ messageId, content }) => {
      try {
        if (!messageId || !content?.trim()) return;
        const msg = await Message.findByIdAndUpdate(messageId, { content: content.trim(), edited: true }, { new: true })
          .populate("sender", "username avatar")
          .populate("replyTo");
        
        if (msg) {
          io.to(String(msg.room)).emit("message:edited", { message: normaliseMsg(msg) });
        }
      } catch (err) { console.error("message:edit:", err.message); }
    });

    // ── 7. Delete message ────────────────────────────────────────────────────
    socket.on("message:delete", async ({ messageId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;
        msg.deleted = true;
        msg.content = "This message was deleted";
        await msg.save();
        io.to(String(msg.room)).emit("message:deleted", { messageId });
      } catch (err) { console.error("message:delete:", err.message); }
    });

    // ── 8. React to message ──────────────────────────────────────────────────
    socket.on("message:react", async ({ messageId, emoji }) => {
      try {
        if (!messageId || !emoji) return;
        const userId = getSenderIdFromSocket(socket.id, connectedUsers);
        if (!userId) return;

        const msg = await Message.findById(messageId);
        if (!msg) return;

        const existingIdx = msg.reactions.findIndex(r => String(r.user) === String(userId) && r.emoji === emoji);
        if (existingIdx > -1) {
          msg.reactions.splice(existingIdx, 1);
        } else {
          msg.reactions.push({ user: userId, emoji });
        }
        await msg.save();

        io.to(String(msg.room)).emit("message:reacted", { messageId, reactions: groupReactions(msg.reactions) });
      } catch (err) { console.error("message:react:", err.message); }
    });

    // ── 9. WebRTC — Calls ────────────────────────────────────────────────────
    socket.on("call:initiate", async ({ roomId, receiverId, callType, callerId, callerName, callId: clientCallId }) => {
      try {
        const resolvedCallerId = socket.userId || callerId;
        if (!resolvedCallerId) return;

        console.log(`📞 Call Initiated by ${callerName} to ${receiverId || roomId}`);
        let activeCallId = clientCallId;

        // Ensure call is logged in DB even if client didn't call API (e.g. Group Calls)
        if (!activeCallId) {
          const newCall = await Call.create({
            room: roomId || null,
            callerId: resolvedCallerId,
            receiverId: receiverId || null,
            callType: callType || "video",
            status: "ringing",
            startedAt: Date.now()
          });
          activeCallId = newCall._id;
        }

        if (roomId && resolvedCallerId) {
          let resolvedType = callType;
          let resolvedCallerName = callerName;
          let startedAt = Date.now();

          if (activeCallId) {
            const call = await Call.findById(activeCallId).populate("callerId", "username");
            if (call) {
              startedAt = call.startedAt || startedAt;
              resolvedType = call.callType || resolvedType;
              resolvedCallerName = call.callerId?.username || resolvedCallerName;
            }
          }

          const timeLabel = new Date(startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          const content = `${resolvedType === "video" ? "📹" : "📞"} ${resolvedType === "video" ? "Video call" : "Voice call"} • ${timeLabel} • by ${resolvedCallerName || "Someone"}`;

          const msg = await Message.create({
            room: roomId,
            sender: resolvedCallerId,
            content,
            messageType: "text",
          });
          const full = await Message.findById(msg._id).populate("sender", "username avatar").lean();
          io.to(roomId).emit("message:new", { message: normaliseMsg(full) });
        }

        if (receiverId) {
          const receiverSocket = connectedUsers.get(String(receiverId));
          if (receiverSocket) {
            io.to(receiverSocket).emit("call:incoming", { callerId: resolvedCallerId, callerName, callType, roomId, receiverId, callId: activeCallId });
          }
        } else if (roomId) {
          const room = await Room.findById(roomId).select("members");
          if (room?.members) {
            room.members.forEach((memberId) => {
              if (String(memberId) === String(resolvedCallerId)) return;
              const targetSocket = connectedUsers.get(String(memberId));
              if (targetSocket) {
                io.to(targetSocket).emit("call:incoming", { callerId: resolvedCallerId, callerName, callType, roomId, isGroup: true, callId: activeCallId });
              }
            });
          }
        }
      } catch (err) {
        console.error("call:initiate error:", err.message);
      }
    });

    socket.on("call:accept", ({ callId, callerId }) => {
      (async () => {
        try {
          if (callId) {
            await Call.findByIdAndUpdate(callId, { status: "accepted" }).catch(() => {});
          }
        } catch (err) {
          console.error("call:accept update:", err.message);
        }
      })();

      const callerSocket = connectedUsers.get(String(callerId));
      if (callerSocket) io.to(callerSocket).emit("call:accepted", { callId });
    });

    socket.on("call:offer", ({ target, offer, callerId }) => {
      const tgt = connectedUsers.get(String(target));
      if (tgt) io.to(tgt).emit("call:offer", { offer, callerId });
    });

    socket.on("call:answer", ({ target, answer, callerId }) => {
      console.log(`📶 Call Answer from ${callerId} to ${target}`);
      const tgt = connectedUsers.get(String(target));
      if (tgt) io.to(tgt).emit("call:answer", { answer, callerId });
    });

    socket.on("call:ice-candidate", ({ target, candidate, senderId }) => {
      const tgt = connectedUsers.get(String(target));
      if (tgt) io.to(tgt).emit("call:ice-candidate", { candidate, senderId });
    });

    socket.on("call:reject", ({ callId, callerId }) => {
      (async () => {
        try {
          const userId = getSenderIdFromSocket(socket.id, connectedUsers);
          if (!userId || !callId) return;

          const call = await Call.findById(callId).populate("callerId", "username");
          if (!call?.room) return;

          call.status = "rejected";
          call.endedAt = Date.now();
          if (call.startedAt) call.duration = Math.round((call.endedAt - call.startedAt) / 1000);
          await call.save().catch(() => {});

          const dur = call.duration || 0;
          const mm = Math.floor(dur / 60);
          const ss = dur % 60;
          const durLabel = dur ? ` • ${mm}m ${String(ss).padStart(2, "0")}s` : "";
          const content = `📵 ${call.callType === "video" ? "Video call" : "Voice call"}${durLabel} • declined`;

          const msg = await Message.create({ room: call.room, sender: userId, content, messageType: "text" });
          const full = await Message.findById(msg._id).populate("sender", "username avatar").lean();
          io.to(String(call.room)).emit("message:new", { message: normaliseMsg(full) });
        } catch (err) { console.error("call:reject message:", err.message); }
      })();

      const callerSocket = connectedUsers.get(String(callerId));
      if (callerSocket) io.to(callerSocket).emit("call:rejected", { callId });
    });

    socket.on("call:end", ({ roomId, callId, targetId }) => {
      (async () => {
        try {
          const userId = getSenderIdFromSocket(socket.id, connectedUsers);
          if (!userId) return;

          let rid = roomId || null;
          let content = "📴 Call ended";

          if (callId) {
            const call = await Call.findById(callId);
            if (call?.room) rid = rid || String(call.room);

            if (call) {
              call.status = "ended";
              call.endedAt = Date.now();
              if (call.startedAt) call.duration = Math.round((call.endedAt - call.startedAt) / 1000);
              await call.save().catch(() => {});
            }

            const dur = call?.duration || 0;
            const mm = Math.floor(dur / 60);
            const ss = dur % 60;
            content = `📴 ${call?.callType === "video" ? "Video call" : "Voice call"}${dur ? ` • ${mm}m ${String(ss).padStart(2, "0")}s` : ""} • ended`;
          }

          if (rid) {
            const msg = await Message.create({ room: rid, sender: userId, content, messageType: "text" });
            const full = await Message.findById(msg._id).populate("sender", "username avatar").lean();
            io.to(rid).emit("message:new", { message: normaliseMsg(full) });
          }
        } catch (err) { console.error("call:end message:", err.message); }
      })();

      if (roomId) io.to(roomId).emit("call:ended", { callId });
      if (targetId) {
        const tgt = connectedUsers.get(String(targetId));
        if (tgt) io.to(tgt).emit("call:ended", { callId });
      }
    });

    socket.on("call:user-join-room", ({ roomId, targetId }) => {
      const userId = socket.userId || getSenderIdFromSocket(socket.id, connectedUsers);
      if (!userId) return;
      console.log(`👥 User ${userId} joined room ${roomId}`);
      if (targetId) {
        const tgt = connectedUsers.get(String(targetId));
        if (tgt) io.to(tgt).emit("call:user-joined", { socketId: socket.id, userId, roomId: roomId || null });
        return;
      }
      if (roomId) {
        socket.to(roomId).emit("call:user-joined", { socketId: socket.id, userId, roomId });
      }
    });

    socket.on("call:media-toggle", ({ roomId, type, enabled, targetId }) => {
      const userId = socket.userId || getSenderIdFromSocket(socket.id, connectedUsers);
      if (targetId) {
        const tgt = connectedUsers.get(String(targetId));
        if (tgt) io.to(tgt).emit("call:media-toggle", { userId, type, enabled });
      } else if (roomId) {
        socket.to(roomId).emit("call:media-toggle", { userId, type, enabled });
      }
    });

    socket.on("call:screenshare-toggle", ({ roomId, isSharing, targetId }) => {
      const userId = socket.userId || getSenderIdFromSocket(socket.id, connectedUsers);
      if (targetId) {
        const tgt = connectedUsers.get(String(targetId));
        if (tgt) io.to(tgt).emit("call:screenshare-toggle", { userId, isSharing });
      } else if (roomId) {
        socket.to(roomId).emit("call:screenshare-toggle", { userId, isSharing });
      }
    });

    socket.on("disconnect", async () => {
      try {
        const userId = getSenderIdFromSocket(socket.id, connectedUsers);
        if (!userId) return;
        connectedUsers.delete(userId);

        const user = await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: Date.now() }, { new: true });

        io.emit("user:status", { userId, isOnline: false });
        io.to(ADMIN_ROOM).emit("admin:activity", {
          type: "offline", userId,
          message: `${user?.username || "User"} went offline`,
          at: new Date(),
        });

        if (user?.username) {
          for (const [roomId, names] of typingState.entries()) {
            if (names.has(user.username)) {
              names.delete(user.username);
              io.to(roomId).emit("typing:update", { roomId, users: [...names] });
            }
          }
        }
      } catch (err) { console.error("disconnect:", err.message); }
    });
  });
};

function getSenderIdFromSocket(socketId, map) {
  for (const [uid, sid] of map.entries()) {
    if (sid === socketId) return uid;
  }
  return null;
}

async function getUserFromSocket(socketId, map) {
  const userId = getSenderIdFromSocket(socketId, map);
  if (!userId) return null;
  return await User.findById(userId).select("username").lean();
}

module.exports = chatSocket;
