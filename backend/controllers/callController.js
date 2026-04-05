const Call  = require("../models/Call");
const User  = require("../models/User");

const normaliseCall = (c) => ({
  _id:        c._id,
  roomId:     c.room,
  callType:   c.callType,
  status:     c.status,
  startedAt:  c.startedAt,
  endedAt:    c.endedAt,
  duration:   c.duration,
  caller:     c.callerId ? { _id: c.callerId._id, username: c.callerId.username, avatar: c.callerId.avatar } : null,
  receiver:   c.receiverId ? { _id: c.receiverId._id, username: c.receiverId.username, avatar: c.receiverId.avatar } : null,
});

const initiateCall = async (req, res) => {
  try {
    const { receiverId, callType = "audio", roomId } = req.body;
    // receiverId is optional (null for group calls)

    const call = await Call.create({
      callerId:   req.user.id,
      receiverId: receiverId || null,
      callType,
      room:       roomId || null,
      status:     "ringing",
    });

    const full = await Call.findById(call._id).populate("callerId", "username avatar").populate("receiverId", "username avatar");
    return res.status(201).json({ call: normaliseCall(full) });
  } catch (err) {
    console.error("initiateCall:", err.message);
    return res.status(500).json({ error: "Failed to initiate call" });
  }
};

const updateCall = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["accepted", "rejected", "missed", "ended"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status invalid` });
    }

    const call = await Call.findById(id);
    if (!call) return res.status(404).json({ error: "Call not found" });

    call.status = status;
    if (["ended", "rejected", "missed"].includes(status)) {
      call.endedAt = Date.now();
      if (call.startedAt) {
         call.duration = Math.round((call.endedAt - call.startedAt) / 1000);
      }
    }

    await call.save();
    const full = await Call.findById(call._id).populate("callerId", "username avatar").populate("receiverId", "username avatar");
    return res.json({ call: normaliseCall(full) });
  } catch (err) {
    console.error("updateCall:", err.message);
    return res.status(500).json({ error: "Failed to update call" });
  }
};

const getCallHistory = async (req, res) => {
  try {
    const calls = await Call.find({
      $or: [
        { callerId: req.user.id },
        { receiverId: req.user.id }
      ]
    })
    .populate("callerId", "username avatar")
    .populate("receiverId", "username avatar")
    .sort({ startedAt: -1 })
    .limit(50);

    return res.json({ calls: (calls || []).map(normaliseCall) });
  } catch (err) {
    console.error("getCallHistory:", err.message);
    return res.status(500).json({ error: "Failed to fetch call history" });
  }
};

const getMissedCalls = async (req, res) => {
  try {
    const calls = await Call.find({
      receiverId: req.user.id,
      status:     "missed"
    })
    .populate("callerId", "username avatar")
    .sort({ startedAt: -1 })
    .limit(20);

    return res.json({ calls: (calls || []).map(normaliseCall) });
  } catch (err) {
    console.error("getMissedCalls:", err.message);
    return res.status(500).json({ error: "Failed to fetch missed calls" });
  }
};

module.exports = { initiateCall, updateCall, getCallHistory, getMissedCalls };
