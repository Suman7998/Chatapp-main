const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid"); // Optional, but let's use default ObjectId for now

const roomSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true },
    description: { type: String, default: "" },
    isPrivate:   { type: Boolean, default: false },
    isGroup:     { type: Boolean, default: true },
    inviteCode:  { type: String, unique: true, sparse: true },
    createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members:     [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // For direct messages (isGroup = false), we use members[0] and members[1]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Room", roomSchema);
