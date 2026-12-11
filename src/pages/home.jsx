import { useState, useEffect } from "react";
import Moviecard from "../components/Moviecard";
import { searchMovies, getPopularMovies } from "../services/api";
import "../css/Home.css";

function Home() {
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [streamActive, setStreamActive] = useState(false);
  const [server, setServer] = useState("binge");
  const [searchQuery, setSearchQuery] = useState("");
  const [movies, setMovies] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const loadPopularMovies = async () => {
      try {
        const popularMovies = await getPopularMovies(controller.signal);
        if (!controller.signal.aborted) {
          setMovies(popularMovies);
        }
      } catch (err) {
        if (!controller.signal.aborted && err.name !== "AbortError") {
          console.log(err);
          setError("Failed to load movies. Check your internet connection and try again.");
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

  const handleSelectMovie = (movie) => {
    setSelectedMovie(movie);
    setStreamActive(false);
    setServer("binge");
  };

  const handleCloseModal = () => {
    setSelectedMovie(null);
    setStreamActive(false);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim() || loading) return;

    setError(null);
    setLoading(true);
    try {
      const searchResults = await searchMovies(searchQuery);
      setMovies(searchResults);
      setError(null);
      setSearchQuery("");
    } catch (err) {
      console.log(err);
      setError("Failed to search movies. Check your internet connection and try again.");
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
        <button type="submit" className="search-button">
          Search
        </button>
      </form>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">Loading.....</div>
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

      {selectedMovie && (
        <div className="player-modal" onClick={handleCloseModal}>
          <div className="player-content" onClick={(e) => e.stopPropagation()}>
            <div className="player-header">
              <div>
                <h3>{selectedMovie.title}</h3>
                <span className="player-meta">
                  {releaseYear ? `${releaseYear} • ` : ""}ID: {selectedMovie.id}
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
                <button
                  type="button"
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
                      Ready in the Cine Pulse player. Press Play Stream to load the embed player or open directly in a new tab if blocked.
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
                  frameBorder="0"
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