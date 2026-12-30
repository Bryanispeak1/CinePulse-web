import { useEffect, useState } from "react";
import { useAuth } from "../contexts/useAuth";
import { requestPasswordReset, resetPassword } from "../services/backend";
import "../css/AuthModal.css";
import { API_BASE } from "../services/api";




export default function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    setAuthModalMode,
    openAuthModal,
    closeAuthModal,
    loginUser,
    signupUser,
  } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  // Open the reset view automatically if the URL contains ?resetToken=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get("resetToken");
    if (!tokenFromUrl) return;

    setResetToken(tokenFromUrl);
    setError("");
    setStatusMessage("");
    setAuthModalMode("reset");
    openAuthModal?.("reset");

    params.delete("resetToken");
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState({}, "", nextUrl);
  }, [openAuthModal, setAuthModalMode]);

  if (!authModalOpen) return null;

  const isSignup = authModalMode === "signup";
  const isForgot = authModalMode === "forgot";
  const isReset = authModalMode === "reset";

  function switchMode(nextMode) {
    setAuthModalMode(nextMode);
    setError("");
    setStatusMessage("");
    setPassword("");
    setNewPassword("");
    setShowPassword(false);
  }

  function handleClose() {
    setError("");
    setStatusMessage("");
    setPassword("");
    setNewPassword("");
    setShowPassword(false);
    setSubmitting(false);
    closeAuthModal();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setStatusMessage("");
    setSubmitting(true);

    try {
      if (isForgot) {
        const res = await requestPasswordReset(email.trim());
        setStatusMessage(
          res?.message ||
            "If an account exists for that email, a reset link has been sent.",
        );
      } else if (isReset) {
        const res = await resetPassword(resetToken.trim(), newPassword);
        setStatusMessage(
          res?.message || "Password updated. You can sign in now.",
        );
        setResetToken("");
        setNewPassword("");
        setAuthModalMode("login");
      } else if (isSignup) {
        await signupUser({ name: name.trim(), email: email.trim(), password });
        setName("");
        setEmail("");
        setPassword("");
        setShowPassword(false);
      } else {
        await loginUser({ email: email.trim(), password });
        setName("");
        setEmail("");
        setPassword("");
        setShowPassword(false);
      }
    } catch (err) {
      setError(err?.message || "Request failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const titleText = isReset
    ? "Set a new password"
    : isForgot
      ? "Reset your password"
      : isSignup
        ? "Create your Cine-Pulse account"
        : "Sign in to Cine-Pulse";

  const subtitleText = isReset
    ? "Enter your reset token and choose a new password."
    : isForgot
      ? "We’ll send a reset link if an account matches your email."
      : isSignup
        ? "Sync your watchlist, favorites, history, and Holiday Mode."
        : "Welcome back—pick up right where you left off.";

  return (
    <div
      className="auth-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cinepulse-auth-title"
      onClick={handleClose}
    >
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="auth-modal-header">
          <div>
            <h2 id="cinepulse-auth-title" className="auth-modal-title">
              {titleText}
            </h2>
            <p className="auth-modal-subtitle">{subtitleText}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close authentication modal"
            className="auth-modal-close"
          >
            ✕
          </button>
        </div>

        {!isForgot && !isReset && (
          <div className="auth-modal-tabs">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`auth-modal-tab ${!isSignup ? "active" : ""}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`auth-modal-tab ${isSignup ? "active" : ""}`}
            >
              Sign Up
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-modal-form">
          {isSignup && (
            <div>
              <label className="auth-modal-label" htmlFor="auth-name">
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Bryan"
                className="auth-modal-input"
              />
            </div>
          )}

          {(isSignup || (!isForgot && !isReset) || isForgot) && (
            <div>
              <label className="auth-modal-label" htmlFor="auth-email">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="auth-modal-input"
              />
            </div>
          )}

          {!isForgot && !isReset && (
            <div>
              <label className="auth-modal-label" htmlFor="auth-password">
                Password
              </label>
              <div className="auth-modal-password-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isSignup ? "At least 8 characters" : "Your password"
                  }
                  className="auth-modal-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="auth-modal-eye-btn"
                >
                  {showPassword ? "🙈" : "👁"}
                </button>
              </div>
            </div>
          )}

          {isReset && (
            <>
              <div>
                <label className="auth-modal-label" htmlFor="auth-reset-token">
                  Reset Token
                </label>
                <input
                  id="auth-reset-token"
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="auth-modal-input"
                />
              </div>

              <div>
                <label className="auth-modal-label" htmlFor="auth-new-password">
                  New Password
                </label>
                <input
                  id="auth-new-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="auth-modal-input"
                />
              </div>
            </>
          )}

          {!isSignup && !isReset && (
            <div className="auth-modal-helper-row">
              {!isForgot ? (
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="auth-modal-link-btn"
                >
                  Forgot password?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="auth-modal-link-btn"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          )}

          {statusMessage && (
            <div className="auth-modal-success">{statusMessage}</div>
          )}
          {error && <div className="auth-modal-error">{error}</div>}
                  <button
            type="submit"
            disabled={submitting}
            className="auth-modal-submit"
          >
            {submitting
              ? isForgot
                ? "Sending link..."
                : isReset
                  ? "Updating password..."
                  : isSignup
                    ? "Creating account..."
                    : "Signing in..."
              : isForgot
                ? "Send Reset Link"
                : isReset
                  ? "Update Password"
                  : isSignup
                    ? "Create Account"
                    : "Sign In"}
          </button>
        </form>

        {!isForgot && !isReset && (
          <div style={{ marginTop: "12px" }}>
            <button
              type="button"
              className="google-auth-btn"
              onClick={() => {
                window.location.href = `${API_BASE}/api/auth/google`;
              }}
            >
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );
}