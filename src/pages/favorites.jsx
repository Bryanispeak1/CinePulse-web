import "../css/Favorites.css";
import { useMovieContext } from "../contexts/useMovieContext";
import Moviecard from "../components/Moviecard";

function Favorites({ onSelect }) {
  const { favorites } = useMovieContext();

  if (favorites && favorites.length > 0) {
    return (
      <div className="favorites">
        <h2>Your Favorite Movies</h2>
        <div className="movies-grid">
          {favorites.map((movie) => (
            <Moviecard movie={movie} key={movie.id} onSelect={onSelect} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="favorites-empty">
      <h2>No favorite Movies yet</h2>
      <p>Start adding to your favorites and they'll appear here.</p>
    </div>
  );
}

export default Favorites;
