import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "../css/Navbar.css";

function NavBar() {
  const [showApkPopup, setShowApkPopup] = useState(true);
  const apkUrl = import.meta.env.VITE_APK_DOWNLOAD_URL?.trim();

  return (
    <>
      <nav className="navbar">
        <div className="navbar-brand">
          <Link to="/">Cine Pulse</Link>
        </div>
        <div className="navbar-links">
          <NavLink to="/" className="nav-link">
            Home
          </NavLink>
          <NavLink to="/favorites" className="nav-link">
            Favorites
          </NavLink>
          <NavLink to="/watchlist" className="nav-link">
            Watchlist
          </NavLink>
          <NavLink to="/anime" className="nav-link">
            Anime
          </NavLink>
          {apkUrl && (
            <a
              href={apkUrl}
              download="CinePulse.apk"
              className="nav-link nav-apk-btn"
            >
              Download APK?
            </a>
          )}
        </div>
      </nav>

      {showApkPopup && apkUrl && (
        <div
          className="apk-banner-popup"
          role="region"
          aria-label="Download APK"
        >
          <span>Want the mobile experience? Download APK?</span>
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
