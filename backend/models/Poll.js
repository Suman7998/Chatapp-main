const mongoose = require("mongoose");

const pollSchema = new mongoose.Schema(
  {
    room:      { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    creator:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question:  { type: String, required: true },
    options:   [{
      text:      { type: String, required: true },
      voteCount: { type: Number, default: 0 }
    }],
    votes:     [{
      user:      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      optionIdx: { type: Number, required: true }
    }],
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Poll", pollSchema);
