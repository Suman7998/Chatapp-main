const express = require("express");
const router = express.Router();
const { getMessages, editMessage, deleteMessage } = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

router.get("/:roomId", protect, getMessages);
router.put("/edit/:id", protect, editMessage);
router.delete("/delete/:id", protect, deleteMessage);

module.exports = router;
