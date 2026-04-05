const { check } = require("express-validator");
const express = require("express");
const router = express.Router();
const { registerUser, authUser, getUserProfile, logoutUser } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validationMiddleware");
const { authLimiter } = require("../middleware/rateLimiter");

router.post(
  "/register",
  [
    check("username", "Username is required").not().isEmpty(),
    check("email", "Please include a valid email").isEmail(),
    check("password", "Password must be at least 6 characters").isLength({ min: 6 }),
    validate,
  ],
  registerUser
);

router.post(
  "/login",
  [
    authLimiter,
    check("email", "Please include a valid email").isEmail(),
    check("password", "Password is required").exists(),
    validate,
  ],
  authUser
);

router.get("/me", protect, getUserProfile);
router.post("/logout", protect, logoutUser);

module.exports = router;
