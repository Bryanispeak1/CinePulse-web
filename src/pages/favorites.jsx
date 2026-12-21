import "../css/Favorites.css";
import { useMovieContext } from "../contexts/useMovieContext";
import Moviecard from "../components/Moviecard";
import { useNavigate } from "react-router-dom";

function Favorites() {
  const { favorites } = useMovieContext();
  const navigate = useNavigate();

  const handleSelectMovie = (movie) => {
    // Home listens for location.state.playMovie and opens the player
    navigate("/", { state: { playMovie: movie } });
  };

  if (favorites?.length > 0) {
    return (
      <div className="favorites">
        <div className="favorites-header">
          <div>
            <h2>Your Favorite Movies</h2>
            <p className="favorites-subtitle">
              Tap any movie to jump straight into the player
            </p>
          </div>
          <span className="favorites-count">
            {favorites.length} {favorites.length === 1 ? "movie" : "movies"}
          </span>
        </div>

        <div className="movies-grid">
          {favorites.map((movie) => (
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
          ♥
        </span>
        <h2>No favorite movies yet</h2>
        <p>
          Start adding movies to your favorites and they&apos;ll appear here.
        </p>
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

export default Favorites;
