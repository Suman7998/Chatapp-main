const mongoose = require("mongoose");

const friendSchema = new mongoose.Schema(
  {
    // Minimalist pair logic: userLow < userHigh (alphabetical/numeric)
    userLow:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userHigh: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

friendSchema.index({ userLow: 1, userHigh: 1 }, { unique: true });

module.exports = mongoose.model("Friend", friendSchema);
