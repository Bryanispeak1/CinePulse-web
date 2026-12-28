import { useState, useEffect, useCallback, useMemo } from "react";
import Moviecard from "../components/Moviecard";
import { searchMovies, getPopularMovies } from "../services/api";
import "../css/Home.css";
import {
  getRecentlyWatched,
  addToRecentlyWatched,
  clearRecentlyWatched,
} from "../utils/recentlyWatched";
import { useLocation, useNavigate } from "react-router-dom";
import { getPreferences, updatePreferences } from "../services/backend";
import { syncRecentlyWatchedFromBackend } from "../utils/recentlyWatched";
import { useAuth } from "../contexts/useAuth";
import { usePreviewGate } from "../hooks/usePreviewGate";

const TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";
const TMDB_POSTER_BASE = "https://image.tmdb.org/t/p/w500";

const HOLIDAY_FILTERS = ["All", "Family & Comedy", "Animated", "Feel-Good"];
const STRING_LIGHTS = [
  "gold",
  "pine",
  "crimson",
  "gold",
  "ice",
  "pine",
  "crimson",
  "gold",
  "pine",
  "ice",
  "crimson",
  "gold",
];

// Lightweight pure-CSS snowflake presets (no JS animation loop)
const SNOWFLAKES = [
  { left: "4%", size: 4, duration: "11s", delay: "0s", opacity: 0.7 },
  { left: "10%", size: 3, duration: "14s", delay: "2s", opacity: 0.5 },
  { left: "16%", size: 5, duration: "10s", delay: "4s", opacity: 0.65 },
  { left: "22%", size: 3, duration: "13s", delay: "1s", opacity: 0.45 },
  { left: "29%", size: 4, duration: "12s", delay: "5s", opacity: 0.6 },
  { left: "36%", size: 5, duration: "15s", delay: "0.5s", opacity: 0.5 },
  { left: "43%", size: 3, duration: "9s", delay: "3s", opacity: 0.75 },
  { left: "50%", size: 4, duration: "13s", delay: "6s", opacity: 0.55 },
  { left: "57%", size: 3, duration: "11s", delay: "1.5s", opacity: 0.6 },
  { left: "63%", size: 5, duration: "14s", delay: "3.5s", opacity: 0.5 },
  { left: "70%", size: 4, duration: "10s", delay: "0.8s", opacity: 0.7 },
  { left: "76%", size: 3, duration: "16s", delay: "2.5s", opacity: 0.45 },
  { left: "82%", size: 5, duration: "12s", delay: "4.5s", opacity: 0.65 },
  { left: "88%", size: 3, duration: "11s", delay: "1.2s", opacity: 0.55 },
  { left: "94%", size: 4, duration: "13s", delay: "5.2s", opacity: 0.6 },
];

function getImageUrl(path, base = TMDB_POSTER_BASE) {
  if (!path) return "";
  return path.startsWith("http") ? path : `${base}${path}`;
}

function matchesHolidayFilter(movie, filter) {
  if (filter === "All") return true;
  const genres = Array.isArray(movie?.genre_ids) ? movie.genre_ids : [];
  const text = `${movie?.title || ""} ${movie?.overview || ""}`.toLowerCase();

  if (filter === "Animated") {
    return (
      genres.includes(16) ||
      /klaus|polar express|grinch|animation|animated|elf/i.test(text)
    );
  }
  if (filter === "Family & Comedy") {
    return (
      genres.includes(10751) ||
      genres.includes(35) ||
      /home alone|elf|comedy|family|prank/i.test(text)
    );
  }
  if (filter === "Feel-Good") {
    return (
      (movie?.vote_average ?? 0) >= 6.5 ||
      /heart|miracle|christmas|holiday|joy|warm/i.test(text)
    );
  }
  return true;
}

function Home() {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [streamActive, setStreamActive] = useState(false);
  const [server, setServer] = useState("binge");
  const [searchQuery, setSearchQuery] = useState("");
  const [movies, setMovies] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentlyWatched, setRecentlyWatched] = useState(() =>
    getRecentlyWatched(),
  );
  const [lastSearch, setLastSearch] = useState("");
  const [heroIndex, setHeroIndex] = useState(0);
  const [festiveMode, setFestiveMode] = useState(() => {
    const saved = localStorage.getItem("cinepulse_festive_mode");
    return saved === null ? true : saved === "true";
  });
  const [holidayMovies, setHolidayMovies] = useState([]);
  const [holidayFilter, setHolidayFilter] = useState("All");
  const location = useLocation();
  const navigate = useNavigate();

  // Sync global festive attribute for Favorites/Watchlist/Navbar tinting
  useEffect(() => {
    document.documentElement.dataset.festive = festiveMode ? "true" : "false";
  }, [festiveMode]);

  const toggleFestiveMode = useCallback(() => {
    setFestiveMode((prev) => {
      const next = !prev;
      localStorage.setItem("cinepulse_festive_mode", String(next));
      updatePreferences({ festiveMode: next }).catch((err) => {
        console.warn("Failed to sync festive mode:", err.message);
      });
      return next;
    });
  }, []);

  const filteredHolidayMovies = useMemo(() => {
    if (holidayFilter === "All") return holidayMovies;
    const matched = holidayMovies.filter((m) =>
      matchesHolidayFilter(m, holidayFilter),
    );
    return matched.length > 0 ? matched : holidayMovies;
  }, [holidayMovies, holidayFilter]);
  const handleHolidayFilterChange = useCallback((chip) => {
    setHolidayFilter(chip);
    updatePreferences({ holidayFilter: chip }).catch((err) => {
      console.warn("Failed to sync holiday filter:", err.message);
    });
  }, []);

  const heroMovies = useMemo(() => {
    if (lastSearch || movies.length === 0) return [];
    return movies.filter((m) => m.backdrop_path || m.poster_path).slice(0, 5);
  }, [movies, lastSearch]);

  // Auto-advance hero every 7s without scroll-snap glitches
  useEffect(() => {
    if (heroMovies.length <= 1 || selectedMovie) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroMovies.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [heroMovies.length, selectedMovie]);

  const activeHero = heroMovies[heroIndex] || heroMovies[0] || null;

  const handleSelectMovie = useCallback((movie, autoPlay = false) => {
    setSelectedMovie(movie);
    setStreamActive(autoPlay);
    setServer("binge");

    const updated = addToRecentlyWatched(movie);
    setRecentlyWatched(updated);
  }, []);

  const handleClearRecentlyWatched = useCallback(() => {
    clearRecentlyWatched();
    setRecentlyWatched([]);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedMovie(null);
    setStreamActive(false);
  }, []);

  const [prevIncomingMovie, setPrevIncomingMovie] = useState(null);
  const incomingMovie = location.state?.playMovie || null;

  if (incomingMovie !== prevIncomingMovie) {
    setPrevIncomingMovie(incomingMovie);
    if (incomingMovie) {
      setSelectedMovie(incomingMovie);
      setStreamActive(true);
      setServer("binge");

      const updated = addToRecentlyWatched(incomingMovie);
      setRecentlyWatched(updated);
    }
  }

  useEffect(() => {
    let active = true;

    async function syncInitialData() {
      // Sync Recently Watched from backend into localStorage
      syncRecentlyWatchedFromBackend();

      // Sync Holiday Mode preference
      try {
        const prefs = await getPreferences();
        if (!active) return;

        if (typeof prefs?.festiveMode === "boolean") {
          setFestiveMode(prefs.festiveMode);
          localStorage.setItem(
            "cinepulse_festive_mode",
            String(prefs.festiveMode),
          );
        }
        if (typeof prefs?.holidayFilter === "string") {
          setHolidayFilter(prefs.holidayFilter);
          localStorage.setItem(
            "cinepulse_holiday_filter",
            String(prefs.holidayFilter),
          );
        }
      } catch (err) {
        console.warn("Backend offline, using local preferences:", err.message);
      }
    }

    syncInitialData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!location.state?.playMovie) return;
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    const controller = new AbortController();

    const loadPopularMovies = async () => {
      try {
        const popularMovies = await getPopularMovies(controller.signal);
        if (!controller.signal.aborted) {
          setMovies(popularMovies);
          setError(null);
        }
      } catch (err) {
        if (!controller.signal.aborted && err.name !== "AbortError") {
          console.error(err);
          setError(
            "Failed to load movies. Check your internet connection and try again.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadPopularMovies();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!festiveMode) return;
    let cancelled = false;

    const loadHolidayPicks = async () => {
      try {
        const queries = ["Home Alone", "Klaus", "Elf", "The Polar Express"];
        const responses = await Promise.all(
          queries.map((q) => searchMovies(q).catch(() => [])),
        );

        if (cancelled) return;

        const seen = new Set();
        const picks = [];
        for (const list of responses) {
          for (const movie of list.slice(0, 3)) {
            if (!movie?.id || seen.has(movie.id)) continue;
            if (!movie.poster_path && !movie.backdrop_path) continue;
            seen.add(movie.id);
            picks.push(movie);
          }
        }
        setHolidayMovies(picks.slice(0, 10));
      } catch (err) {
        console.error("Failed to load holiday picks:", err);
      }
    };

    loadHolidayPicks();
    return () => {
      cancelled = true;
    };
  }, [festiveMode]);

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query || loading) return;

    setError(null);
    setLoading(true);

    try {
      const searchResults = await searchMovies(query);
      setMovies(searchResults);
      setLastSearch(query);
      setHeroIndex(0);
      setSearchQuery("");
    } catch (err) {
      console.error(err);
      setError(
        "Failed to search movies. Check your internet connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBackToPopular = async () => {
    setLastSearch("");
    setHeroIndex(0);
    setError(null);
    setLoading(true);

    try {
      const popularMovies = await getPopularMovies();
      setMovies(popularMovies);
    } catch (err) {
      console.error(err);
      setError(
        "Failed to load movies. Check your internet connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const movieEmbedUrl = selectedMovie
    ? server === "binge"
      ? `https://bingeapi.st/embed/movie/${selectedMovie.id}`
      : `https://vidlink.pro/movie/${selectedMovie.id}`
    : "";
    const handlePreviewExpire = useCallback(() => {
  setStreamActive(false);
}, []);

const { previewLocked, secondsLeft, resetPreviewGate } = usePreviewGate({
  isAuthenticated,
  openAuthModal,
  active: Boolean(selectedMovie && streamActive),
  mediaKey: selectedMovie ? `${selectedMovie.id}-${server}` : null,
  onExpire: handlePreviewExpire,
});

  const releaseYear = selectedMovie?.release_date
    ? selectedMovie.release_date.split("-")[0]
    : selectedMovie?.year || "";

  return (
    <div className={`home ${festiveMode ? "festive-active" : ""}`}>
      {festiveMode && (
        <>
          <div className="snowfall-layer" aria-hidden="true">
            {SNOWFLAKES.map((flake, idx) => (
              <span
                key={idx}
                className="snowflake"
                style={{
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  animationDuration: flake.duration,
                  animationDelay: flake.delay,
                  opacity: flake.opacity,
                }}
              />
            ))}
          </div>
          <div className="winter-vignette" aria-hidden="true" />
        </>
      )}

      {/* Compact Liquid Glass Search Bar + Holiday Toggle */}
      <div className="home-topbar">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search movies, genres, titles..."
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="search-button" disabled={loading}>
            Search
          </button>
        </form>

        <button
          type="button"
          className={`festive-toggle-btn ${festiveMode ? "on" : ""}`}
          onClick={toggleFestiveMode}
          aria-pressed={festiveMode}
          title={festiveMode ? "Turn off holiday mode" : "Turn on holiday mode"}
        >
          {festiveMode ? "❄ Holiday On" : "❄ Holiday Off"}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Featured Hero Carousel (Hidden while viewing search results) */}
      {!loading && !lastSearch && activeHero && (
        <section className="hero-carousel">
          {festiveMode && (
            <div className="glass-string-lights" aria-hidden="true">
              {STRING_LIGHTS.map((tone, idx) => (
                <span
                  key={idx}
                  className={`string-bulb bulb-${tone}`}
                  style={{ animationDelay: `${(idx % 4) * 0.35}s` }}
                />
              ))}
            </div>
          )}

          <div
  className={`preview-countdown-pill ${secondsLeft <= 5 ? "is-urgent" : ""}`}
>
  Guest preview: {secondsLeft}s left
</div>

          <div
            className="hero-backdrop"
            style={{
              backgroundImage: `url(${getImageUrl(
                activeHero.backdrop_path || activeHero.poster_path,
                TMDB_BACKDROP_BASE,
              )})`,
            }}
          >
            <div className="hero-gradient" />

            <div className="hero-content">
              <span className="hero-badge">Featured</span>
              <h1 className="hero-title">{activeHero.title}</h1>
              <div className="hero-meta">
                {activeHero.release_date
                  ? activeHero.release_date.slice(0, 4)
                  : "TBA"}
                {" • "}★{" "}
                {activeHero.vote_average
                  ? activeHero.vote_average.toFixed(1)
                  : "—"}
              </div>
              {activeHero.overview && (
                <p className="hero-overview">{activeHero.overview}</p>
              )}

              <div className="hero-actions">
                <button
                  type="button"
                  className="hero-play-btn"
                  onClick={() => handleSelectMovie(activeHero, true)}
                >
                  ▶️ Watch Now
                </button>
                <button
                  type="button"
                  className="hero-glass-btn"
                  onClick={() => handleSelectMovie(activeHero, false)}
                >
                  Details
                </button>
              </div>
            </div>

            {heroMovies.length > 1 && (
              <>
                <button
                  type="button"
                  className="hero-nav hero-nav-prev"
                  aria-label="Previous featured movie"
                  onClick={() =>
                    setHeroIndex(
                      (prev) =>
                        (prev - 1 + heroMovies.length) % heroMovies.length,
                    )
                  }
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="hero-nav hero-nav-next"
                  aria-label="Next featured movie"
                  onClick={() =>
                    setHeroIndex((prev) => (prev + 1) % heroMovies.length)
                  }
                >
                  ›
                </button>

                <div className="hero-dots">
                  {heroMovies.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-label={`Show ${m.title}`}
                      className={`hero-dot ${idx === heroIndex ? "active" : ""}`}
                      onClick={() => setHeroIndex(idx)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Holiday Picks Rail (Only visible when Festive Mode is on) */}
      {festiveMode && !lastSearch && filteredHolidayMovies.length > 0 && (
        <section className="home-section holiday-picks-section">
          <div className="section-header">
            <h2 className="section-title holiday-picks-title">
              🎄 Holiday Picks
            </h2>
            <span className="holiday-picks-badge">Festive</span>
          </div>

          <div
            className="holiday-filter-chips"
            role="group"
            aria-label="Holiday filters"
          >
            {HOLIDAY_FILTERS.map((chip) => (
              <button
                key={chip}
                type="button"
                className={`holiday-chip ${holidayFilter === chip ? "active" : ""}`}
                onClick={() => handleHolidayFilterChange(chip)}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="movies-rail holiday-rail">
            {filteredHolidayMovies.map((movie) => (
              <div className="rail-item" key={`holiday-${movie.id}`}>
                <Moviecard
                  movie={movie}
                  onSelect={handleSelectMovie}
                  festive={festiveMode}
                  isHolidayPick
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Watched Rail */}
      {recentlyWatched.length > 0 && (
        <section className="home-section">
          <div className="section-header">
            <h2 className="section-title">Recently Watched</h2>
            <button
              type="button"
              className="clear-history-btn"
              onClick={handleClearRecentlyWatched}
            >
              Clear History
            </button>
          </div>
          <div className="movies-rail">
            {recentlyWatched.map((movie) => (
              <div className="rail-item" key={`recent-${movie.id}`}>
                <Moviecard
                  movie={movie}
                  onSelect={handleSelectMovie}
                  festive={festiveMode}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Catalog */}
      {loading ? (
        <div className="loading">Loading movies...</div>
      ) : (
        <section className="home-section">
          <div className="section-header">
            <h2 className="section-title">
              {lastSearch ? `Results for "${lastSearch}"` : "Movies"}
            </h2>
            {lastSearch && (
              <button
                type="button"
                className="clear-history-btn"
                onClick={handleBackToPopular}
              >
                Back to Popular
              </button>
            )}
          </div>

          {movies.length === 0 ? (
            <div className="empty-state">
              {lastSearch
                ? `No movies found for "${lastSearch}". Try a different search.`
                : "No movies available right now."}
            </div>
          ) : (
            <div className="movies-grid">
              {movies.map((movie) => (
                <Moviecard
                  movie={movie}
                  key={movie.id}
                  onSelect={handleSelectMovie}
                  festive={festiveMode}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Responsive Player Modal */}
      {selectedMovie && (
        <div className="player-modal" onClick={handleCloseModal}>
          <div className="player-content" onClick={(e) => e.stopPropagation()}>
            <div className="player-header">
              <div className="player-title-wrap">
                <h3>{selectedMovie.title}</h3>
                <span className="player-meta">
                  {releaseYear ? `${releaseYear} • ` : ""}
                  ID: {selectedMovie.id}
                </span>
              </div>
              <button
                type="button"
                className="player-close-btn"
                onClick={handleCloseModal}
                aria-label="Close player"
              >
                ✕
              </button>
            </div>

            <div className="episode-controls">
              <button
                type="button"
                className="glass-control-btn"
                onClick={() => {
                  setServer((prev) => (prev === "binge" ? "vidlink" : "binge"));
                  setStreamActive(false);
                }}
              >
                Source: {server === "binge" ? "Server 1" : "Server 2"}
              </button>

              <button
                type="button"
                className="play-stream-btn"
                onClick={() => setStreamActive(true)}
              >
                {streamActive ? "Reload Stream" : "Play Stream"}
              </button>

              {streamActive && (
                <button
                  type="button"
                  className="glass-control-btn"
                  onClick={() => setStreamActive(false)}
                >
                  Stop Frame
                </button>
              )}
            </div>

<div className="custom-player-stage">
  {!streamActive ? (
    <div className="player-preview-card">
      {selectedMovie.poster_path && (
        <img
          src={getImageUrl(selectedMovie.poster_path)}
          alt={selectedMovie.title}
          className="player-preview-poster"
        />
      )}
      <div className="player-preview-details">
        <h4>{selectedMovie.title}</h4>
        <p>
          {previewLocked && !isAuthenticated
            ? "Your 30-second guest preview ended. Sign in to keep watching full streams."
            : isAuthenticated
              ? "Ready in the Cine Pulse player. Press Play Stream to load the embed player."
              : "Guests get a 30-second preview. Sign in anytime for uninterrupted playback."}
        </p>
        <div className="player-preview-actions">
          {!isAuthenticated && previewLocked ? (
            <>
              <button
                type="button"
                className="play-stream-btn"
                onClick={() => openAuthModal("login")}
              >
                Sign In to Continue
              </button>
              <button
                type="button"
                className="glass-control-btn"
                onClick={() => openAuthModal("signup")}
              >
                Sign Up
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="play-stream-btn"
                onClick={() => {
                  resetPreviewGate();
                  setStreamActive(true);
                }}
              >
                Play Stream
              </button>
              {isAuthenticated && (
                <a
                  href={movieEmbedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="player-external-link"
                >
                  Open in New Tab
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  ) : (
    <div className="player-iframe-wrap">
      {!isAuthenticated && (
        <div className="preview-countdown-pill">
          Guest preview: {secondsLeft}s left
        </div>
      )}
      <iframe
        key={`${selectedMovie.id}-${server}`}
        src={movieEmbedUrl}
        title={selectedMovie.title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    </div>
  )}
</div>

            <p className="embed-fallback-note">
              Embed blocked or redirected?{" "}
              <a href={movieEmbedUrl} target="_blank" rel="noopener noreferrer">
                Open stream in a new tab
              </a>
              .
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
