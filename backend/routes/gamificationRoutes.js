const express = require("express");
const router = express.Router();
const { getLeaderboard, getMyStats, awardXPRoute } = require("../controllers/gamificationController");
const { protect } = require("../middleware/authMiddleware");

router.get("/leaderboard", protect, getLeaderboard);
router.get("/my-stats",    protect, getMyStats);
router.post("/award-xp",   protect, awardXPRoute);

module.exports = router;
