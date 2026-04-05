const express = require("express");
const router = express.Router();
const { createPoll, getRoomPolls, votePoll, deletePoll } = require("../controllers/pollController");
const { protect } = require("../middleware/authMiddleware");

router.post("/",                protect, createPoll);
router.get("/:roomId",          protect, getRoomPolls);
router.post("/:pollId/vote",    protect, votePoll);
router.delete("/:pollId",       protect, deletePoll);

module.exports = router;
