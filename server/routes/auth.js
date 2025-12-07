const express = require("express");
const router = express.Router();
const {
  register,
  login,
  logout,
  getCurrentUser,
  updateUserProfile
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { validateRegistration, validateLogin } = require("../middleware/validation");

/**
 * Authentication routes
 * - POST /register -> create a new user
 * - POST /login -> authenticate and return token
 * - POST /logout -> clear auth token (requires auth)
 * - GET /me -> return current authenticated user
 * - PUT /update -> update current user's profile
 */

router.post("/register", validateRegistration, register);
router.post("/login", validateLogin, login);
router.post("/logout", protect, logout);
router.get("/me", protect, getCurrentUser);
router.put("/update", protect, updateUserProfile); // new route

module.exports = router;