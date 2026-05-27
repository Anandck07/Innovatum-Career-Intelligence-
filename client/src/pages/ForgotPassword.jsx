import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "../components/ui/Button";
import api from "../services/api";

const ForgotPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const hasToken = useMemo(() => Boolean(token), [token]);

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [resetUrl, setResetUrl] = useState("");

  const handleRequestReset = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setPreviewUrl("");
    setResetUrl("");
    setLoading(true);

    try {
      const { data } = await api.post("/auth/forgot-password", {
        email: email.toLowerCase().trim(),
      });
      setMessage(data.message || "If your email exists, a reset link has been sent.");
      setPreviewUrl(data.previewUrl || "");
      setResetUrl(data.resetUrl || "");
    } catch (err) {
      setError(err.response?.data?.message || "Could not connect to server. Please ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", {
        token,
        newPassword,
      });
      setMessage(data.message || "Password reset successful.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset password.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "input-base";

  return (
    <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 animate-fade-up">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl dark:shadow-gray-950/40 border border-gray-100 dark:border-gray-800 p-8">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            {hasToken ? "Set a new password" : "Forgot your password?"}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            {hasToken
              ? "Enter your new password below to complete the reset."
              : "Enter your account email and we'll send a password reset link."}
          </p>

          {hasToken ? (
            <form className="space-y-4" onSubmit={handleResetPassword}>
              <input
                type="password"
                placeholder="New password"
                className={inputClass}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Confirm new password"
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? "Resetting..." : "Reset password"}
              </Button>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={handleRequestReset}>
              <input
                type="email"
                placeholder="Email address"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? "Sending..." : "Send reset link"}
              </Button>
            </form>
          )}

          {message && (
            <p className="mt-4 text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl px-4 py-3">
              {message}
            </p>
          )}

          {previewUrl && (
            <p className="mt-3 text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 break-all">
              Email preview URL: <a href={previewUrl} target="_blank" rel="noreferrer" className="underline text-primary dark:text-primary-light">{previewUrl}</a>
            </p>
          )}

          {resetUrl && (
            <p className="mt-3 text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 break-all">
              Dev reset URL: <a href={resetUrl} target="_blank" rel="noreferrer" className="underline text-primary dark:text-primary-light">{resetUrl}</a>
            </p>
          )}

          {error && (
            <p className="mt-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl px-4 py-3">
              {error}
            </p>
          )}

          <p className="text-sm text-gray-500 dark:text-gray-400 mt-6 text-center">
            Back to{" "}
            <Link to="/login" className="font-semibold text-primary dark:text-primary-light hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
};

export default ForgotPassword;
