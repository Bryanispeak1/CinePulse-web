import { useState, useEffect } from "react";
import { MovieContext } from "./useMovieContext";
import {
  getFavorites,
  addToFavorites as apiAddToFavorites,
  removeFromFavorites as apiRemoveFromFavorites,
  getWatchlist,
  addToWatchlist as apiAddToWatchlist,
  removeFromWatchlist as apiRemoveFromWatchlist,
} from "../services/backend";

function readStorageArray(key) {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Map frontend movie object -> backend API payload
function toApiMovie(movie) {
  return {
    movieId: String(movie.id),
    title: movie.title || movie.name || "Untitled",
    posterPath: movie.poster_path || movie.posterPath || null,
    releaseDate: movie.release_date || movie.first_air_date || null,
  };
}

// Map backend item -> frontend movie object shape
function fromApiMovie(item) {
  return {
    id: Number(item.movieId) || item.movieId,
    title: item.title,
    poster_path: item.posterPath || null,
    release_date: item.releaseDate || null,
    addedAt: item.addedAt,
  };
}

export const MovieProvider = ({ children }) => {
  const [favorites, setFavorites] = useState(() =>
    readStorageArray("favorites"),
  );
  const [watchlist, setWatchlist] = useState(() =>
    readStorageArray("watchlist"),
  );

  // Keep localStorage mirrored as an offline/instant cache
  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  // Initial sync from backend (falls back silently to localStorage if server is offline)
  useEffect(() => {
    let active = true;

    async function syncFromBackend() {
      try {
        const [favData, watchData] = await Promise.all([
          getFavorites(),
          getWatchlist(),
        ]);

        if (!active) return;

        if (Array.isArray(favData?.items)) {
          setFavorites(favData.items.map(fromApiMovie));
        }
        if (Array.isArray(watchData?.items)) {
          setWatchlist(watchData.items.map(fromApiMovie));
        }
      } catch (err) {
        console.warn("Backend offline, using localStorage cache:", err.message);
      }
    }

    syncFromBackend();
    return () => {
      active = false;
    };
  }, []);

  const addToFavorites = (movie) => {
    if (favorites.some((item) => String(item.id) === String(movie.id))) return;

    setFavorites((prev) => [...prev, movie]);
    apiAddToFavorites(toApiMovie(movie)).catch((err) => {
      console.warn("Failed to sync favorite to backend:", err.message);
    });
  };

  const removeFromFavorites = (movieId) => {
    setFavorites((prev) =>
      prev.filter((movie) => String(movie.id) !== String(movieId)),
    );
    apiRemoveFromFavorites(String(movieId)).catch((err) => {
      console.warn("Failed to delete favorite from backend:", err.message);
    });
  };

  const isFavorite = (movieId) => {
    return favorites.some((movie) => String(movie.id) === String(movieId));
  };

  const addToWatchlist = (movie) => {
    if (watchlist.some((item) => String(item.id) === String(movie.id))) return;

    setWatchlist((prev) => [...prev, movie]);
    apiAddToWatchlist(toApiMovie(movie)).catch((err) => {
      console.warn("Failed to sync watchlist item to backend:", err.message);
    });
  };

  const removeFromWatchlist = (movieId) => {
    setWatchlist((prev) =>
      prev.filter((movie) => String(movie.id) !== String(movieId)),
    );
    apiRemoveFromWatchlist(String(movieId)).catch((err) => {
      console.warn(
        "Failed to delete watchlist item from backend:",
        err.message,
      );
    });
  };

  const isInWatchlist = (movieId) => {
    return watchlist.some((movie) => String(movie.id) === String(movieId));
  };

  const value = {
    favorites,
    addToFavorites,
    removeFromFavorites,
    isFavorite,
    watchlist,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
  };

  return (
    <MovieContext.Provider value={value}>{children}</MovieContext.Provider>
  );
};
