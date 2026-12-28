import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { useMovieContext } from "../contexts/useMovieContext";
import "../css/Navbar.css";

function NavBar() {
  const [showApkPopup, setShowApkPopup] = useState(true);
  const apkUrl = import.meta.env.VITE_APK_DOWNLOAD_URL?.trim();

  const { user, isAuthenticated, openAuthModal, logoutUser } = useAuth();
  const { syncing, syncNow } = useMovieContext();

  const getNavClass = ({ isActive }) =>
    isActive ? "nav-link active" : "nav-link";

  const getMobileTabClass = ({ isActive }) =>
    isActive ? "mobile-nav-item active" : "mobile-nav-item";

  const handleOpenAuth = (mode) => {
    openAuthModal(mode);
  };

  const handleSync = () => {
    syncNow();
  };

  const handleLogout = () => {
    logoutUser();
  };

  return (
    <>
      <header className="navbar-shell">
        <nav className="navbar" aria-label="Primary navigation">
          <div className="navbar-brand">
            <Link to="/">Cine Pulse</Link>
          </div>

          <div className="navbar-links desktop-only">
            <NavLink to="/" end className={getNavClass}>
              Home
            </NavLink>
            <NavLink to="/favorites" className={getNavClass}>
              Favorites
            </NavLink>
            <NavLink to="/watchlist" className={getNavClass}>
              Watchlist
            </NavLink>
            <NavLink to="/anime" className={getNavClass}>
              Anime
            </NavLink>
            {apkUrl && (
              <a
                href={apkUrl}
                download="CinePulse.apk"
                className="nav-link nav-apk-btn"
              >
                Download APK
              </a>
            )}

            <div className="nav-auth">
              {isAuthenticated ? (
                <>
                  <span className="nav-user">{user?.name || user?.email}</span>
                  <button
                    type="button"
                    className="nav-link nav-sync-btn"
                    onClick={handleSync}
                    disabled={syncing}
                  >
                    {syncing ? "Syncing..." : "Sync"}
                  </button>
                  <button
                    type="button"
                    className="nav-link nav-logout-btn"
                    onClick={handleLogout}
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="nav-link nav-auth-btn"
                    onClick={() => handleOpenAuth("login")}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    className="nav-link nav-auth-btn"
                    onClick={() => handleOpenAuth("signup")}
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mobile-top-actions mobile-only">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  className="nav-link nav-sync-btn mobile-action-btn"
                  onClick={handleSync}
                  disabled={syncing}
                >
                  {syncing ? "..." : "Sync"}
                </button>
                <button
                  type="button"
                  className="nav-link nav-logout-btn mobile-action-btn"
                  onClick={handleLogout}
                >
                  Out
                </button>
              </>
            ) : (
              <button
                type="button"
                className="nav-link nav-auth-btn mobile-action-btn"
                onClick={() => handleOpenAuth("login")}
              >
                Sign In
              </button>
            )}
          </div>
        </nav>
      </header>

      <nav
        className="mobile-bottom-nav mobile-only"
        aria-label="Mobile navigation"
      >
        <NavLink to="/" end className={getMobileTabClass}>
          <span className="mobile-nav-icon" aria-hidden="true">
            ⌂
          </span>
          <span>Home</span>
        </NavLink>
        <NavLink to="/favorites" className={getMobileTabClass}>
          <span className="mobile-nav-icon" aria-hidden="true">
            ♥
          </span>
          <span>Favorites</span>
        </NavLink>
        <NavLink to="/watchlist" className={getMobileTabClass}>
          <span className="mobile-nav-icon" aria-hidden="true">
            +
          </span>
          <span>Watchlist</span>
        </NavLink>
        <NavLink to="/anime" className={getMobileTabClass}>
          <span className="mobile-nav-icon" aria-hidden="true">
            ✦
          </span>
          <span>Anime</span>
        </NavLink>
      </nav>

      {showApkPopup && apkUrl && (
        <div
          className="apk-banner-popup"
          role="region"
          aria-label="Download APK"
        >
          <span className="apk-banner-text">
            Want the mobile experience? Grab the Cine Pulse APK.
          </span>
          <div className="apk-banner-actions">
            <a
              href={apkUrl}
              download="CinePulse.apk"
              className="apk-banner-download"
            >
              Download APK
            </a>
            <button
              type="button"
              className="apk-banner-close"
              onClick={() => setShowApkPopup(false)}
              aria-label="Close APK popup"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default NavBar;