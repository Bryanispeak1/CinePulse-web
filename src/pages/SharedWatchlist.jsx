import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import "../css/SharedWatchlist.css";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:10000"
).replace(/\/+$/, "");

export default function SharedWatchlist() {
  const { code } = useParams();
  const { user, openAuthModal } = useAuth();

  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cloning, setCloning] = useState(false);
  const [cloned, setCloned] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchShared() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `${API_BASE}/api/share/${encodeURIComponent(code)}`,
        );
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data?.error || "Shared watchlist not found.");
        }

        if (active) {
          setList(data);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Could not load this watchlist.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (code) {
      fetchShared();
    }

    return () => {
      active = false;
    };
  }, [code]);

  async function handleClone() {
    if (!user) {
      openAuthModal("login");
      return;
    }

    const token = localStorage.getItem("cinepulse_auth_token");
    if (!token) {
      openAuthModal("login");
      return;
    }

    setCloning(true);
    try {
      const movies = list?.movies || [];
      await Promise.all(
        movies.map((movie) =>
          fetch(`${API_BASE}/api/watchlist`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(movie),
          }),
        ),
      );
      setCloned(true);
    } catch {
      setError("Could not clone movies right now. Please try again.");
    } finally {
      setCloning(false);
    }
  }

  if (loading) {
    return (
      <div className="shared-page">
        <p className="shared-status">Loading shared watchlist...</p>
      </div>
    );
  }

  if (error || !list) {
    return (
      <div className="shared-page">
        <div className="shared-error-card">
          <h2>Watchlist Unavailable</h2>
          <p>{error || "This link may be invalid or removed."}</p>
          <Link to="/" className="shared-btn-primary">
            Back to Cine-Pulse
          </Link>
        </div>
      </div>
    );
  }

  const formattedDate = list.createdAt
    ? new Date(list.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <div className="shared-page">
      <div className="shared-header">
        <div>
          <span className="shared-badge">Shared Watchlist</span>
          <h1 className="shared-title">{list.title}</h1>
          <p className="shared-meta">
            Curated by <strong>{list.ownerName}</strong>
            {formattedDate ? ` • ${formattedDate}` : ""} • {list.movies.length}{" "}
            {list.movies.length === 1 ? "movie" : "movies"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClone}
          disabled={cloning || cloned || list.movies.length === 0}
          className="shared-btn-primary"
        >
          {cloned
            ? "Added to Your Watchlist ✓"
            : cloning
              ? "Adding..."
              : user
                ? "Clone to My Watchlist"
                : "Sign in to Clone"}
        </button>
      </div>

      {list.movies.length === 0 ? (
        <p className="shared-status">This watchlist is empty.</p>
      ) : (
        <div className="shared-grid">
          {list.movies.map((movie, index) => {
            const poster = movie.poster_path
              ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
              : movie.poster || movie.image || "";
            const title = movie.title || movie.name || "Untitled";
            const year = (
              movie.release_date ||
              movie.first_air_date ||
              ""
            ).slice(0, 4);

            return (
              <div key={movie.id || index} className="shared-movie-card">
                {poster ? (
                  <img
                    src={poster}
                    alt={title}
                    className="shared-movie-poster"
                    loading="lazy"
                  />
                ) : (
                  <div className="shared-movie-placeholder">No Poster</div>
                )}
                <div className="shared-movie-info">
                  <h3 className="shared-movie-title">{title}</h3>
                  {year && <span className="shared-movie-year">{year}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
