import { useState } from "react";
import { useAuth } from "../contexts/useAuth";
import "../css/AuthModal.css";

export default function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    setAuthModalMode,
    closeAuthModal,
    loginUser,
    signupUser,
  } = useAuth();

  

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!authModalOpen) return null;

  const isSignup = authModalMode === "signup";

  function handleClose() {
    setError("");
    setPassword("");
    setShowPassword(false);
    setSubmitting(false);
    closeAuthModal();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (isSignup) {
        await signupUser({ name: name.trim(), email: email.trim(), password });
      } else {
        await loginUser({ email: email.trim(), password });
      }
      setName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
    } catch (err) {
      setError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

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
              {isSignup
                ? "Create your Cine-Pulse account"
                : "Sign in to Cine-Pulse"}
            </h2>
            <p className="auth-modal-subtitle">
              {isSignup
                ? "Sync your watchlist, favorites, history, and Holiday Mode."
                : "Welcome back—pick up right where you left off."}
            </p>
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

        <div className="auth-modal-tabs">
          <button
            type="button"
            onClick={() => {
              setAuthModalMode("login");
              setError("");
            }}
            className={`auth-modal-tab ${!isSignup ? "active" : ""}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalMode("signup");
              setError("");
            }}
            className={`auth-modal-tab ${isSignup ? "active" : ""}`}
          >
            Sign Up
          </button>
        </div>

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
                {showPassword ? (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && <div className="auth-modal-error">{error}</div>}

          <button
            type="submit"
            disabled={submitting}
            className="auth-modal-submit"
          >
            {submitting
              ? isSignup
                ? "Creating account..."
                : "Signing in..."
              : isSignup
                ? "Create Account"
                : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

