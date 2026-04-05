const express = require("express");
const router  = express.Router();
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { getStats, getUsers, getRooms, getCalls, deleteUser, deleteRoom } = require("../controllers/adminController");

router.use(protect, adminOnly);

router.get("/stats",          getStats);
router.get("/users",          getUsers);
router.get("/rooms",          getRooms);
router.get("/calls",          getCalls);     // ← call logs
router.delete("/users/:id",   deleteUser);
router.delete("/rooms/:id",   deleteRoom);

module.exports = router;

