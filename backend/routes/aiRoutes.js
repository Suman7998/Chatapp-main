const express = require("express");
const router = express.Router();
const {
  analyzeSentiment,
  smartReplies,
  explainMessage,
  summarizeChat,
  flagMessage,
  getFlaggedMessages,
  unflagMessage,
  translateText,
  suggestRooms,
} = require("../controllers/aiController");
const { protect } = require("../middleware/authMiddleware");

router.post("/sentiment",       protect, analyzeSentiment);
router.post("/smart-replies",   protect, smartReplies);
router.post("/explain",         protect, explainMessage);
router.post("/summarize",       protect, summarizeChat);
router.post("/flag-message",    protect, flagMessage);
router.get("/flagged-messages", protect, getFlaggedMessages);
router.post("/unflag-message",  protect, unflagMessage);
router.post("/translate",       protect, translateText);
router.get("/suggest-rooms",    protect, suggestRooms);

module.exports = router;
