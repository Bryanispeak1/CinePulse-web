import "../css/Favorites.css";
import { useMovieContext } from "../contexts/useMovieContext";
import Moviecard from "../components/Moviecard";
import { useNavigate } from "react-router-dom";

function Watchlist() {
  const { watchlist } = useMovieContext();
  const navigate = useNavigate();

  const handleSelectMovie = (movie) => {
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
