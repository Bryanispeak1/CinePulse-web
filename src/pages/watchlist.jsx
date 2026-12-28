import "../css/Favorites.css";
import { useMovieContext } from "../contexts/useMovieContext";
import { useAuth } from "../contexts/useAuth";
import Moviecard from "../components/Moviecard";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:10000").replace(
  /\/+$/,
  "",
);

function Watchlist() {
  const { watchlist } = useMovieContext();
  const { openAuthModal } = useAuth();
  const navigate = useNavigate();

  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState("");

  async function handleShareWatchlist() {
    setShareError("");
    setCopied(false);

    const token = localStorage.getItem("cinepulse_auth_token");
    if (!token) {
      openAuthModal("login");
      return;
    }

    if (!Array.isArray(watchlist) || watchlist.length === 0) {
      setShareError("Add at least one movie before sharing.");
      return;
    }

    setSharing(true);
    try {
      const res = await fetch(`${API_BASE}/api/share`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: "My Cine-Pulse Watchlist",
          movies: watchlist,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not create share link.");
      }

      const link = data.url || `${window.location.origin}/shared/${data.shareCode}`;
      setShareUrl(link);

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        setCopied(true);
      }
    } catch (err) {
      setShareError(err?.message || "Sharing failed.");
    } finally {
      setSharing(false);
    }
  }

  const handleSelectMovie = (movie) => {
     if (!isAuthenticated) {
    openAuthModal("login");
    return;
  }
    // Home listens for location.state.playMovie and opens the player
    navigate("/", { state: { playMovie: movie } });
  };

  if (watchlist?.length > 0) {
    return (
      <div className="favorites">
        <div className="favorites-header">
          <div>
            <h2>Your Watchlist</h2>
            <p className="favorites-subtitle">
              Saved titles ready whenever you want to press play
            </p>
          </div>
          <span className="favorites-count">
            {watchlist.length} {watchlist.length === 1 ? "movie" : "movies"}
          </span>
        </div>

        <div className="watchlist-share-bar">
          <button
            type="button"
            onClick={handleShareWatchlist}
            disabled={sharing || watchlist.length === 0}
            className="shared-btn-primary"
          >
            {sharing
              ? "Creating Link..."
              : copied
                ? "Link Copied ✓"
                : "Share Watchlist"}
          </button>

          {shareUrl && (
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="watchlist-share-link"
            >
              {shareUrl}
            </a>
          )}

          {shareError && (
            <span className="watchlist-share-error">{shareError}</span>
          )}
        </div>

        <div className="movies-grid">
          {watchlist.map((movie) => (
            <Moviecard
              movie={movie}
              key={movie.id}
              onSelect={handleSelectMovie}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="favorites-empty">
      <div className="favorites-empty-card">
        <span className="favorites-empty-icon" aria-hidden="true">
          +
        </span>
        <h2>Your watchlist is empty</h2>
        <p>Click + on any movie card to save it to watch later.</p>
        <button
          type="button"
          className="hero-play-btn"
          onClick={() => navigate("/")}
        >
          Browse Movies
        </button>
      </div>
    </div>
  );
}

export default Watchlist;