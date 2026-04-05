const express  = require("express");
const router   = express.Router();
const { initiateCall, updateCall, getCallHistory, getMissedCalls } = require("../controllers/callController");
const { protect } = require("../middleware/authMiddleware");

router.post("/",          protect, initiateCall);
router.patch("/:id",      protect, updateCall);
router.get("/history",    protect, getCallHistory);
router.get("/missed",     protect, getMissedCalls);

module.exports = router;
