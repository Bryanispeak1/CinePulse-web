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
        <h2>Your Favorite Movies</h2>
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
      <h2>No favorite movies yet</h2>
      <p>Start adding movies to your favorites and they&apos;ll appear here.</p>
    </div>
  );
}

export default Favorites;
