const express = require("express");
const {
  register,
  login,
  logout,
  getProfile,
  sendEmailOtp,
  verifyEmailOtp,
  sendLoginOtp,
  loginWithOtp,
  requestPasswordReset,
  resetPassword,
  verifySupabaseSession,
  completeProfile,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/send-otp", sendEmailOtp);
router.post("/verify-otp", verifyEmailOtp);
router.post("/send-login-otp", sendLoginOtp);
router.post("/login-with-otp", loginWithOtp);
router.post("/forgot-password", requestPasswordReset);
router.post("/reset-password", resetPassword);
router.post("/verify-supabase-session", verifySupabaseSession);
router.patch("/complete-profile", protect, completeProfile);
router.get("/me", protect, getProfile);

module.exports = router;
