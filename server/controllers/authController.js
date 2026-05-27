const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const supabase = require("../config/supabase");
const { sendOtpEmail } = require("../utils/mailer");

const OTP_EXPIRY_MS = Number(process.env.OTP_EXPIRY_MS || 5 * 60 * 1000);
const OTP_RESEND_WAIT_MS = Number(process.env.OTP_RESEND_WAIT_MS || 60 * 1000);
const OTP_LENGTH = 6;
const COOKIE_NAME = "innovatum_token";

const generateOtp = () => {
  const min = 10 ** (OTP_LENGTH - 1);
  const max = 10 ** OTP_LENGTH - 1;
  return String(Math.floor(Math.random() * (max - min + 1) + min));
};

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const setAuthCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

/* ── REGISTER ── */
const register = async (req, res) => {
  try {
    const { name, password, role, program, college, phone } = req.body;
    const email = String(req.body.email || "").toLowerCase().trim();

    const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
    if (authError) return res.status(400).json({ message: authError.message });

    const { error: profileError } = await supabase.from("profiles").insert({
      id: authData.user.id,
      name: name.trim(),
      email,
      role: role || "student",
      program: program || "Other",
      college: college?.trim() || "",
      phone: phone?.trim() || "",
    });
    if (profileError) return res.status(400).json({ message: profileError.message });

    const token = generateToken(authData.user.id);
    setAuthCookie(res, token);
    return res.status(201).json({ message: "Registration successful", token, user: { id: authData.user.id, name, email, role: role || "student" } });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

/* ── LOGIN ── */
const login = async (req, res) => {
  try {
    const { password } = req.body;
    const email = String(req.body.email || "").toLowerCase().trim();

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) return res.status(401).json({ message: "Invalid credentials" });

    const { data: profile, error: profileError } = await supabase
      .from("profiles").select("*").eq("id", authData.user.id).single();

    if (email === "innoovatum@gmail.com") {
      const { data: adminProfile } = await supabase
        .from("profiles")
        .upsert({ id: authData.user.id, email, name: "LMS Admin", role: "admin" }, { onConflict: "id" })
        .select().single();
      const token = generateToken(authData.user.id);
      setAuthCookie(res, token);
      return res.json({ message: "Admin Login successful", token, user: { id: authData.user.id, name: adminProfile?.name || "LMS Admin", email, role: "admin" } });
    }

    if (profileError) return res.status(400).json({ message: "Profile not found" });

    const token = generateToken(authData.user.id);
    setAuthCookie(res, token);
    return res.json({ message: "Login successful", token, user: { id: profile.id, name: profile.name, email: profile.email, role: profile.role, lastLoginAt: new Date() } });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

/* ── VERIFY SUPABASE SESSION ── */
const verifySupabaseSession = async (req, res) => {
  try {
    const { supabaseUserId, email, name, avatarUrl } = req.body;
    if (!supabaseUserId) return res.status(400).json({ message: "User ID required" });

    const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", supabaseUserId).single();

    if (error || !profile) {
      if (!email) return res.status(400).json({ message: "Email required for auto-onboarding" });
      const { data: newProfile, error: createError } = await supabase.from("profiles").insert({
        id: supabaseUserId,
        name: name || email.split("@")[0],
        email,
        avatar_url: avatarUrl || "",
        role: email === "innoovatum@gmail.com" ? "admin" : "student",
        program: "Other",
        college: "",
        phone: "",
      }).select().single();
      if (createError) return res.status(400).json({ message: "Failed to create profile", detail: createError.message });
      const token = generateToken(supabaseUserId);
      setAuthCookie(res, token);
      return res.json({ message: "Profile created and synced", token, user: newProfile });
    }

    const token = generateToken(profile.id);
    setAuthCookie(res, token);
    return res.json({ message: "Session synchronized", token, user: { id: profile.id, name: profile.name, email: profile.email, role: profile.role, lastLoginAt: new Date() } });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

/* ── LOGOUT ── */
const logout = (_req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: "lax" });
  return res.json({ message: "Logged out successfully" });
};

/* ── GET PROFILE ── */
const getProfile = (req, res) => res.json(req.user);

/* ── SEND OTP (registration) ── */
const sendEmailOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    if (!email) return res.status(400).json({ message: "Email is required" });

    const { data: existingUser } = await supabase.from("profiles").select("id").eq("email", email).single();
    if (existingUser) return res.status(400).json({ message: "Email already registered" });

    const { data: existing } = await supabase.from("email_otps").select("last_sent_at").eq("email", email).single();
    if (existing && Date.now() - new Date(existing.last_sent_at).getTime() < OTP_RESEND_WAIT_MS) {
      const secondsLeft = Math.ceil((OTP_RESEND_WAIT_MS - (Date.now() - new Date(existing.last_sent_at).getTime())) / 1000);
      return res.status(429).json({ message: `Wait ${secondsLeft}s before requesting a new OTP`, secondsLeft });
    }

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);

    await supabase.from("email_otps").upsert({
      email, otp_hash: otpHash,
      expires_at: new Date(Date.now() + OTP_EXPIRY_MS).toISOString(),
      verified_at: null, attempts: 0,
      last_sent_at: new Date().toISOString(),
    }, { onConflict: "email" });

    const result = await sendOtpEmail({ to: email, otp });
    return res.json({
      message: result.previewUrl ? "OTP sent! Check preview URL." : "OTP sent to your email.",
      resendAfterSec: Math.floor(OTP_RESEND_WAIT_MS / 1000),
      expiresInSec: Math.floor(OTP_EXPIRY_MS / 1000),
      previewUrl: result.previewUrl || undefined,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to send registration OTP" });
  }
};

/* ── VERIFY OTP ── */
const verifyEmailOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const otp = String(req.body.otp || "").trim();
    if (!email || !otp) return res.status(400).json({ message: "Email and OTP are required" });

    const { data: record } = await supabase.from("email_otps").select("*").eq("email", email).single();
    if (!record) return res.status(400).json({ message: "OTP not found. Request a new one" });
    if (new Date(record.expires_at).getTime() < Date.now()) return res.status(400).json({ message: "OTP expired" });
    if (record.attempts >= 5) return res.status(429).json({ message: "Too many attempts. Request a new OTP" });

    const valid = await bcrypt.compare(otp, record.otp_hash);
    if (!valid) {
      await supabase.from("email_otps").update({ attempts: record.attempts + 1 }).eq("email", email);
      return res.status(400).json({ message: "Invalid OTP" });
    }

    await supabase.from("email_otps").update({ verified_at: new Date().toISOString(), attempts: 0 }).eq("email", email);
    return res.json({ message: "Email verified successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

/* ── SEND LOGIN OTP ── */
const sendLoginOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    if (!email) return res.status(400).json({ message: "Email is required" });

    const { data: profile } = await supabase.from("profiles").select("id").eq("email", email).single();
    if (!profile) return res.status(400).json({ message: "No account found with this email" });

    const { data: existing } = await supabase.from("email_otps").select("last_sent_at").eq("email", email).single();
    if (existing && Date.now() - new Date(existing.last_sent_at).getTime() < OTP_RESEND_WAIT_MS) {
      const secondsLeft = Math.ceil((OTP_RESEND_WAIT_MS - (Date.now() - new Date(existing.last_sent_at).getTime())) / 1000);
      return res.status(429).json({ message: `Wait ${secondsLeft}s before requesting a new OTP`, secondsLeft });
    }

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    await supabase.from("email_otps").upsert({
      email, otp_hash: otpHash,
      expires_at: new Date(Date.now() + OTP_EXPIRY_MS).toISOString(),
      verified_at: null, attempts: 0,
      last_sent_at: new Date().toISOString(),
    }, { onConflict: "email" });

    const result = await sendOtpEmail({ to: email, otp });
    return res.json({
      message: result.previewUrl ? "OTP sent! Check preview URL." : "OTP sent to your email.",
      resendAfterSec: Math.floor(OTP_RESEND_WAIT_MS / 1000),
      expiresInSec: Math.floor(OTP_EXPIRY_MS / 1000),
      previewUrl: result.previewUrl || undefined,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

/* ── LOGIN WITH OTP ── */
const loginWithOtp = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const otp = String(req.body.otp || "").trim();
    if (!email || !otp) return res.status(400).json({ message: "Email and OTP are required" });

    const { data: profile } = await supabase.from("profiles").select("*").eq("email", email).single();
    if (!profile) return res.status(401).json({ message: "No account found with this email" });

    const { data: record } = await supabase.from("email_otps").select("*").eq("email", email).single();
    if (!record) return res.status(400).json({ message: "OTP not found. Request a new one" });
    if (new Date(record.expires_at).getTime() < Date.now()) return res.status(400).json({ message: "OTP expired" });
    if (record.attempts >= 5) return res.status(429).json({ message: "Too many attempts. Request a new OTP" });

    const valid = await bcrypt.compare(otp, record.otp_hash);
    if (!valid) {
      await supabase.from("email_otps").update({ attempts: record.attempts + 1 }).eq("email", email);
      return res.status(400).json({ message: "Invalid OTP" });
    }

    await supabase.from("email_otps").delete().eq("email", email);

    const token = generateToken(profile.id);
    setAuthCookie(res, token);
    return res.json({ message: "Login successful", token, user: { id: profile.id, name: profile.name, email: profile.email, role: profile.role, lastLoginAt: new Date() } });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

/* ── PASSWORD RESET (via Supabase Auth) ── */
const requestPasswordReset = async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    if (!email) return res.status(400).json({ message: "Email is required" });
    await supabase.auth.resetPasswordForEmail(email);
    return res.json({ message: "If an account exists for this email, a password reset link has been sent." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return res.status(400).json({ message: error.message });
    return res.json({ message: "Password reset successful. You can now log in." });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

/* ── COMPLETE PROFILE (after Google OAuth) ── */
const completeProfile = async (req, res) => {
  try {
    const { program, college, phone } = req.body;
    if (!college?.trim()) return res.status(400).json({ message: "College is required" });
    const { data, error } = await supabase
      .from("profiles")
      .update({ program: program || "Other", college: college.trim(), phone: phone?.trim() || "" })
      .eq("id", req.user.id)
      .select()
      .single();
    if (error) throw error;
    return res.json({ user: data });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  register, login, logout, getProfile,
  sendEmailOtp, verifyEmailOtp,
  sendLoginOtp, loginWithOtp,
  requestPasswordReset, resetPassword,
  verifySupabaseSession, completeProfile,
};
