const mongoose = require("mongoose");

const callSchema = new mongoose.Schema(
  {
    room:      { type: mongoose.Schema.Types.ObjectId, ref: "Room", default: null },
    callerId:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // for DMs
    callType:  { type: String, enum: ["audio", "video"], default: "audio" },
    status:    { type: String, enum: ["ringing", "missed", "accepted", "rejected", "ended"], default: "ringing" },
    startedAt: { type: Date, default: Date.now },
    endedAt:   { type: Date, default: null },
    duration:  { type: Number, default: 0 }, // seconds
  },
  { timestamps: true }
);

module.exports = mongoose.model("Call", callSchema);
