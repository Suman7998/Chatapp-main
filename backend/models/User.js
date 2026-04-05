const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    email:    { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar:   { type: String, default: "" },
    role:     { type: String, enum: ["user", "admin"], default: "user" },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
    moodTheme: { type: String, default: "classic" },
    bio:            { type: String, default: "" },
    anonymousMode:  { type: Boolean, default: false },
    anonymousName:  { type: String, default: "" },
    mood:           { type: String, default: "neutral" },
    xpPoints:       { type: Number, default: 0 },
    level:          { type: Number, default: 1 },
    reputationScore: { type: Number, default: 0 },
    badges:         [{ id: String, name: String, icon: String }],
  },
  { timestamps: true }
);

// Password hashing middleware
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Password verification
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
