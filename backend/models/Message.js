const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    room:        { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    sender:      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content:     { type: String, required: true },
    messageType: { type: String, enum: ["text", "image", "file", "system"], default: "text" },
    fileUrl:     { type: String, default: "" },
    replyTo:     { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
    reactions:   [{ 
      user:  { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      emoji: { type: String } 
    }],
    deleted:     { type: Boolean, default: false },
    selfDestruct: { type: Number, default: null }, // seconds
    expiresAt:   { type: Date, default: null },
  },
  { timestamps: true }
);

// Auto-delete index for self-destruct messages (Ghost Mode)
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Message", messageSchema);
