import { useState, useEffect, useCallback } from "react";
import { MovieContext } from "./useMovieContext";
import { useAuth } from "../contexts/useAuth";
import { useCloudSync } from "../hooks/useCloudSync";
import {
  addToFavorites as apiAddToFavorites,
  removeFromFavorites as apiRemoveFromFavorites,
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
  const { isAuthenticated, openAuthModal } = useAuth();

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

  const handleSynced = useCallback(
    ({ watchlist: watchData, favorites: favData }) => {
      if (Array.isArray(favData?.items)) {
        setFavorites(favData.items.map(fromApiMovie));
      }
      if (Array.isArray(watchData?.items)) {
        setWatchlist(watchData.items.map(fromApiMovie));
      }
    },
    [],
  );

  const handleCleared = useCallback(() => {
    setFavorites([]);
    setWatchlist([]);
    localStorage.removeItem("favorites");
    localStorage.removeItem("watchlist");
  }, []);

  const { syncing, lastSyncedAt, syncError, syncNow } = useCloudSync(
    handleSynced,
    handleCleared,
  );

  const addToFavorites = (movie) => {
    if (favorites.some((item) => String(item.id) === String(movie.id))) return;

    setFavorites((prev) => [...prev, movie]);

    if (!isAuthenticated) {
      openAuthModal("login");
      return;
    }

    apiAddToFavorites(toApiMovie(movie)).catch((err) => {
      console.warn("Failed to sync favorite to backend:", err.message);
    });
  };

  const removeFromFavorites = (movieId) => {
    setFavorites((prev) =>
      prev.filter((movie) => String(movie.id) !== String(movieId)),
    );

    if (!isAuthenticated) return;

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

    if (!isAuthenticated) {
      openAuthModal("login");
      return;
    }

    apiAddToWatchlist(toApiMovie(movie)).catch((err) => {
      console.warn("Failed to sync watchlist item to backend:", err.message);
    });
  };

  const removeFromWatchlist = (movieId) => {
    setWatchlist((prev) =>
      prev.filter((movie) => String(movie.id) !== String(movieId)),
    );

    if (!isAuthenticated) return;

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
    syncing,
    lastSyncedAt,
    syncError,
    syncNow,
  };

  return (
    <MovieContext.Provider value={value}>{children}</MovieContext.Provider>
  );
};
