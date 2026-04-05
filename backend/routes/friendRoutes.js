const express = require("express");
const router = express.Router();

const {
  getRelationship,
  sendRequest,
  acceptRequest,
  rejectRequest,
  cancelRequest,
} = require("../controllers/friendController");

const { protect } = require("../middleware/authMiddleware");

router.get("/relationship/:userId", protect, getRelationship);
router.post("/request", protect, sendRequest);
router.post("/accept", protect, acceptRequest);
router.post("/reject", protect, rejectRequest);
router.post("/cancel", protect, cancelRequest);

module.exports = router;
