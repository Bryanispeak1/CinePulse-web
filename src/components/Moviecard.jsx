import "../css/Moviecard.css";
import { useMovieContext } from "../contexts/useMovieContext";

function Moviecard({
  movie,
  onSelect,
  festive = false,
  isHolidayPick = false,
}) {
  const {
    isFavorite,
    addToFavorites,
    removeFromFavorites,
    isInWatchlist,
    addToWatchlist,
    removeFromWatchlist,
  } = useMovieContext();
  const favorite = isFavorite(movie.id);
  const watchlisted = isInWatchlist(movie.id);

  function onfavoriteclick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (favorite) removeFromFavorites(movie.id);
    else addToFavorites(movie);
  }

  function onWatchlistclick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (watchlisted) removeFromWatchlist(movie.id);
    else addToWatchlist(movie);
  }

  const showHolidayBadge = festive && isHolidayPick;

  return (
    <div
      className={`movie-card ${festive ? "is-festive" : ""} ${
        showHolidayBadge ? "is-holiday-pick" : ""
      }`}
      onClick={() => onSelect?.(movie)}
    >
      <div className="movie-poster">
        {showHolidayBadge && (
          <span className="holiday-card-tag" aria-hidden="true">
            🎄
          </span>
        )}
        <img
          src={
            movie.poster_path
              ? movie.poster_path.startsWith("http")
                ? movie.poster_path
                : `https://image.tmdb.org/t/p/w500${movie.poster_path}`
              : "https://via.placeholder.com/300x450?text=No+Image"
          }
          alt={movie.title}
        />
        <div className="movie-overlay">
          <button
            type="button"
            className={`favorite-btn ${favorite ? "active" : ""}`}
            data-active={favorite ? "true" : "false"}
            onClick={onfavoriteclick}
          >
            ❤
          </button>
          <button
            type="button"
            className={`watchlist-btn ${watchlisted ? "active" : ""}`}
            data-active={watchlisted ? "true" : "false"}
            onClick={onWatchlistclick}
            title={watchlisted ? "Remove from Watchlist" : "Add to Watchlist"}
          >
            {watchlisted ? "✓" : "+"}
          </button>
        </div>
      </div>
      <div className="movie-info">
        <h3>{movie.title}</h3>
        <p>{movie.release_date?.split("-")[0]}</p>
      </div>
    </div>
  );
}

export default Moviecard;
