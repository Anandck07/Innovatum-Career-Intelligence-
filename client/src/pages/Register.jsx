import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import Button from "../components/ui/Button";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    program: "Other",
    college: "",
    phone: "",
  });
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  useEffect(() => {
    if (verifiedEmail && verifiedEmail !== form.email.toLowerCase().trim()) {
      setOtpVerified(false);
      setOtpSent(false);
      setOtp("");
      setInfo("Email changed. Please verify the new email with OTP.");
    }
  }, [form.email, verifiedEmail]);

  const handleSendOtp = async () => {
    const email = form.email.toLowerCase().trim();
    if (!email) {
      setError("Enter email first to receive OTP.");
      return;
    }

    setError("");
    setInfo("");
    setLoadingOtp(true);

    try {
      const { data } = await api.post("/auth/send-otp", { email });
      setOtpSent(true);
      setOtpVerified(false);
      setVerifiedEmail("");
      setSecondsLeft(data.resendAfterSec || 60);
      setInfo("OTP sent to your email. Check your inbox and enter the code below.");
    } catch (err) {
      if (!err.response) {
        setError("Could not reach server. Start backend and check MONGO_URI in server/.env.");
      } else {
        setError(err.response?.data?.message || "Could not send OTP.");
      }
    } finally {
      setLoadingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const email = form.email.toLowerCase().trim();
    if (!email || !otp) {
      setError("Email and OTP are required for verification.");
      return;
    }

    setError("");
    setInfo("");
    setVerifyingOtp(true);

    try {
      await api.post("/auth/verify-otp", { email, otp });
      setOtpVerified(true);
      setVerifiedEmail(email);
      setInfo("Email verified successfully. You can now complete registration.");
    } catch (err) {
      setError(err.response?.data?.message || "OTP verification failed.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const currentEmail = form.email.toLowerCase().trim();
    if (!otpVerified || verifiedEmail !== currentEmail) {
      setError("Verify your email with OTP before registering.");
      return;
    }

    try {
      await register({ ...form, email: currentEmail });
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  const inputClass = "input-base";

  return (
    <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 animate-fade-up">
      <div className="w-full max-w-5xl grid gap-10 lg:grid-cols-2 items-center">
        {/* Left - Info panel */}
        <aside className="hidden lg:block space-y-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary dark:text-primary-light">
            Get started
          </p>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white leading-tight">
            Create your Innovatum account
          </h2>
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
            Set up once and start building assessment-ready, role-ready skills immediately.
          </p>
          <ul className="space-y-3">
            {["Quick OTP email verification", "Student and instructor role support", "Assessment, analytics, and certificate access"].map((item) => (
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
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Create account</h3>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <input
                placeholder="Full Name"
                className={inputClass}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <input
                type="email"
                placeholder="Email"
                className={inputClass}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />

              <Button
                variant="outline"
                size="lg"
                className="w-full"
                onClick={handleSendOtp}
                disabled={loadingOtp || secondsLeft > 0}
              >
                {loadingOtp ? "Sending..." : secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Send OTP"}
              </Button>

              {otpSent && (
                <>
                  <input
                    placeholder="Enter 6-digit OTP"
                    className={inputClass}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    required
                  />
                  <Button
                    variant={otpVerified ? "secondary" : "outline"}
                    size="lg"
                    className={`w-full ${otpVerified ? "bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900" : ""}`}
                    onClick={handleVerifyOtp}
                    disabled={verifyingOtp || otp.length !== 6}
                  >
                    {verifyingOtp ? "Verifying..." : otpVerified ? "✓ Verified" : "Verify OTP"}
                  </Button>
                </>
              )}

              <input
                type="password"
                placeholder="Password"
                className={inputClass}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />

              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={inputClass}
              >
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
              </select>

              <select
                value={form.program}
                onChange={(e) => setForm({ ...form, program: e.target.value })}
                className={inputClass}
              >
                {["BCA", "Engineering", "PUC", "MBA", "MCA", "Diploma", "Other"].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              <input
                placeholder="College / Institution"
                className={inputClass}
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
              />

              <input
                placeholder="Phone (optional)"
                className={inputClass}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />

              <Button type="submit" size="lg" className="w-full">
                Register
              </Button>
            </form>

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

            <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-primary dark:text-primary-light hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Register;
