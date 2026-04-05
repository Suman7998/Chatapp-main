const express = require("express");
const router  = express.Router();
const {
  createRoom, createOrFindDM, getRooms, getMyRooms,
  joinRoom, joinByInviteCode, leaveRoom, getRoomById,
} = require("../controllers/roomController");
const { protect } = require("../middleware/authMiddleware");

router.get("/my",             protect, getMyRooms);
router.post("/",              protect, createRoom);
router.get("/",               protect, getRooms);
router.post("/dm",            protect, createOrFindDM);    // ← DM room
router.post("/by-invite",     protect, joinByInviteCode);
router.get("/:id",            protect, getRoomById);
router.post("/:roomId/join",  protect, joinRoom);
router.post("/:roomId/leave", protect, leaveRoom);

module.exports = router;
