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
        <h2>Your Watchlist</h2>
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
      <h2>Your watchlist is empty</h2>
      <p>Click + on any movie card to save it to watch later.</p>
    </div>
  );
}

export default Watchlist;
