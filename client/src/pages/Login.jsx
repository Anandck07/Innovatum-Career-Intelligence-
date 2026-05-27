import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import Button from "../components/ui/Button";
import { supabase } from "../services/supabase";

const Login = () => {
  const { login, loginWithOtp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [useOtp, setUseOtp] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const resetOtpState = () => {
    setOtp("");
    setOtpSent(false);
    setSecondsLeft(0);
    setInfo("");
    setError("");
  };

  const handleModeToggle = () => {
    setUseOtp((prev) => !prev);
    resetOtpState();
  };

  const handleSendLoginOtp = async () => {
    const email = form.email.toLowerCase().trim();
    if (!email) { setError("Enter your email first."); return; }
    setError(""); setInfo(""); setLoadingOtp(true);
    try {
      const { data } = await api.post("/auth/send-login-otp", { email });
      setOtpSent(true);
      setSecondsLeft(data.resendAfterSec || 60);
      setInfo("OTP sent to your email. Check your inbox and enter the code below.");
    } catch (err) {
      setError(!err.response ? "Could not reach server. Check backend is running." : err.response?.data?.message || "Could not send OTP.");
    } finally {
      setLoadingOtp(false);
    }
  };

  const handleOtpSubmit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await loginWithOtp(form.email.toLowerCase().trim(), otp);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "OTP login failed.");
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await login(form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  };

  const inputClass = "input-base";

  return (
    <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 animate-fade-up">
      <div className="w-full max-w-5xl grid gap-10 lg:grid-cols-2 items-center">
        {/* Left - Info panel */}
        <aside className="hidden lg:block space-y-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary dark:text-primary-light">
            Welcome back
          </p>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white leading-tight">
            Log in to your Innovatum workspace
          </h2>
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
            Continue your assessments, quizzes, and progress tracking from one secure dashboard.
          </p>
          <ul className="space-y-3">
            {["Access completed and upcoming assessments", "Review scores and analytics instantly", "Continue preparation with AI support"].map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-gray-600 dark:text-gray-400">
                <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-primary dark:text-primary-light text-xs">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </aside>

        {/* Right - Form card */}
        <div className="w-full max-w-md mx-auto lg:mx-0">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl dark:shadow-gray-950/40 border border-gray-100 dark:border-gray-800 p-8">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              {useOtp ? "Login with OTP" : "Sign in"}
            </h3>

            {/* Google Login Button */}
            <div className="mb-6">
              <button
                type="button"
                onClick={async () => {
                  const { error } = await supabase.auth.signInWithOAuth({
                    provider: "google",
                    options: {
                      redirectTo: `${window.location.origin}/login`,
                      queryParams: { access_type: "offline", prompt: "select_account" },
                    },
                  });
                  if (error) setError("Google login failed: " + error.message);
                }}
                className="w-full flex items-center justify-center gap-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 px-6 py-3 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all shadow-sm"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="relative mt-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200 dark:border-gray-800"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white dark:bg-gray-900 px-2 text-gray-500 font-bold tracking-tighter">Or continue with</span>
                </div>
              </div>
            </div>

            {useOtp ? (
              <form className="space-y-4" onSubmit={handleOtpSubmit}>
                <input
                  type="email"
                  placeholder="Email address"
                  className={inputClass}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={handleSendLoginOtp}
                  disabled={loadingOtp || secondsLeft > 0}
                >
                  {loadingOtp ? "Sending..." : secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Send OTP"}
                </Button>
                {otpSent && (
                  <input
                    placeholder="Enter 6-digit OTP"
                    className={inputClass}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    required
                  />
                )}
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={!otpSent || otp.length !== 6}
                >
                  Login with OTP
                </Button>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handlePasswordSubmit}>
                <input
                  type="email"
                  placeholder="Email address"
                  className={inputClass}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  className={inputClass}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <Button type="submit" size="lg" className="w-full">
                  Login
                </Button>
              </form>
            )}

            {info && (
              <p className="mt-4 text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl px-4 py-3">
                {info}
              </p>
            )}
            {error && (
              <p className="mt-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl px-4 py-3">
                {error}
              </p>
            )}

            <div className="mt-6 space-y-3 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                <Link to="/forgot-password" className="font-semibold text-primary dark:text-primary-light hover:underline">
                  Forgot password?
                </Link>
              </p>
              <button
                type="button"
                onClick={handleModeToggle}
                className="text-sm font-medium text-primary dark:text-primary-light hover:underline"
              >
                {useOtp ? "Login with Password instead" : "Login with OTP instead"}
              </button>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                New user?{" "}
                <Link to="/register" className="font-semibold text-primary dark:text-primary-light hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Login;
