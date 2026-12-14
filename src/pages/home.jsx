import { useState, useEffect, useCallback } from "react";
import Moviecard from "../components/Moviecard";
import { searchMovies, getPopularMovies } from "../services/api";
import "../css/Home.css";
import {
  getRecentlyWatched,
  addToRecentlyWatched,
  clearRecentlyWatched,
} from "../utils/recentlyWatched";
import { useLocation, useNavigate } from "react-router-dom";

function Home() {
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
  const location = useLocation();
  const navigate = useNavigate();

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
    if (!location.state?.playMovie) return;
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.state, location.pathname, navigate]);

  // Load popular movies on mount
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

  const releaseYear = selectedMovie?.release_date
    ? selectedMovie.release_date.split("-")[0]
    : selectedMovie?.year || "";

  return (
    <div className="home">
      <form onSubmit={handleSearch} className="search-form">
        <input
          type="text"
          placeholder="Search for movies......."
          className="search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <button type="submit" className="search-button" disabled={loading}>
          Search
        </button>
      </form>

      {error && <div className="error-message">{error}</div>}

      {/* Recently Watched */}
      {recentlyWatched.length > 0 && (
        <div className="recently-watched-section">
          <div className="section-header">
            <h2>Recently Watched</h2>
            <button
              type="button"
              className="clear-history-btn"
              onClick={handleClearRecentlyWatched}
            >
              Clear History
            </button>
          </div>
          <div className="movies-grid">
            {recentlyWatched.map((movie) => (
              <Moviecard
                movie={movie}
                key={`recent-${movie.id}`}
                onSelect={handleSelectMovie}
              />
            ))}
          </div>
        </div>
      )}

      {/* Main catalog */}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="catalog-section">
          <div className="section-header">
            <h2 className="section-title">
              {lastSearch
                ? `Results for "${lastSearch}"`
                : "Popular & Upcoming Movies"}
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
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Player Modal */}
      {selectedMovie && (
        <div className="player-modal" onClick={handleCloseModal}>
          <div className="player-content" onClick={(e) => e.stopPropagation()}>
            <div className="player-header">
              <div>
                <h3>{selectedMovie.title}</h3>
                <span className="player-meta">
                  {releaseYear ? `${releaseYear} • ` : ""}
                  ID: {selectedMovie.id}
                </span>
              </div>
              <button type="button" onClick={handleCloseModal}>
                X
              </button>
            </div>

            <div className="episode-controls">
              <button
                type="button"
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
                <button type="button" onClick={() => setStreamActive(false)}>
                  Stop Frame
                </button>
              )}
            </div>

            <div className="custom-player-stage">
              {!streamActive ? (
                <div className="player-preview-card">
                  {selectedMovie.poster_path && (
                    <img
                      src={
                        selectedMovie.poster_path.startsWith("http")
                          ? selectedMovie.poster_path
                          : `https://image.tmdb.org/t/p/w500${selectedMovie.poster_path}`
                      }
                      alt={selectedMovie.title}
                      className="player-preview-poster"
                    />
                  )}
                  <div className="player-preview-details">
                    <h4>{selectedMovie.title}</h4>
                    <p>
                      Ready in the Cine Pulse player. Press Play Stream to load
                      the embed player or open directly in a new tab if blocked.
                    </p>
                    <div className="player-preview-actions">
                      <button
                        type="button"
                        className="play-stream-btn"
                        onClick={() => setStreamActive(true)}
                      >
                        Play Stream
                      </button>
                      <a
                        href={movieEmbedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="player-external-link"
                      >
                        Open in New Tab
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <iframe
                  key={`${selectedMovie.id}-${server}`}
                  src={movieEmbedUrl}
                  title={selectedMovie.title}
                  width="100%"
                  height="460"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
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
