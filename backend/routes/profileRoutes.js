const express = require("express");
const router = express.Router();
const {
  getMyProfile,
  updateMyProfile,
  getUserProfile,
  giveReputation,
  setSelfDestruct,
} = require("../controllers/profileController");
const { protect } = require("../middleware/authMiddleware");

router.get("/me",              protect, getMyProfile);
router.patch("/me",            protect, updateMyProfile);
router.get("/:userId",         protect, getUserProfile);
router.post("/reputation",     protect, giveReputation);
router.patch("/self-destruct", protect, setSelfDestruct);

module.exports = router;
