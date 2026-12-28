import { useState, useEffect, useCallback } from "react";
import { MovieContext } from "./useMovieContext";
import { useAuth } from "../contexts/useAuth";
import { useCloudSync } from "../hooks/useCloudSync";
import { requireAuth } from "../utils/requireAuth";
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

  // Keep localStorage mirrored as an offline/instant cache for signed-in users
  useEffect(() => {
    if (!isAuthenticated) return;
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    localStorage.setItem("watchlist", JSON.stringify(watchlist));
  }, [watchlist, isAuthenticated]);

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

  const { syncing, lastSyncedAt, syncError, syncNow: rawSyncNow } = useCloudSync(
    handleSynced,
    handleCleared,
  );

  const syncNow = useCallback(() => {
    if (!requireAuth(isAuthenticated, openAuthModal)) return;
    return rawSyncNow();
  }, [isAuthenticated, openAuthModal, rawSyncNow]);

  const isFavorite = useCallback(
    (movieId) =>
      favorites.some((movie) => String(movie.id) === String(movieId)),
    [favorites],
  );

  const isInWatchlist = useCallback(
    (movieId) =>
      watchlist.some((movie) => String(movie.id) === String(movieId)),
    [watchlist],
  );

  const addToFavorites = useCallback(
    (movie) => {
      if (!requireAuth(isAuthenticated, openAuthModal)) return;
      if (favorites.some((item) => String(item.id) === String(movie.id))) return;

      setFavorites((prev) => [...prev, movie]);

      apiAddToFavorites(toApiMovie(movie)).catch((err) => {
        console.warn("Failed to sync favorite to backend:", err.message);
      });
    },
    [favorites, isAuthenticated, openAuthModal],
  );

  const removeFromFavorites = useCallback(
    (movieId) => {
      if (!requireAuth(isAuthenticated, openAuthModal)) return;

      setFavorites((prev) =>
        prev.filter((movie) => String(movie.id) !== String(movieId)),
      );

      apiRemoveFromFavorites(String(movieId)).catch((err) => {
        console.warn("Failed to delete favorite from backend:", err.message);
      });
    },
    [isAuthenticated, openAuthModal],
  );

  const toggleFavorite = useCallback(
    (movie) => {
      if (!requireAuth(isAuthenticated, openAuthModal)) return;
      if (isFavorite(movie.id)) {
        removeFromFavorites(movie.id);
      } else {
        addToFavorites(movie);
      }
    },
    [addToFavorites, isAuthenticated, isFavorite, openAuthModal, removeFromFavorites],
  );

  const addToWatchlist = useCallback(
    (movie) => {
      if (!requireAuth(isAuthenticated, openAuthModal)) return;
      if (watchlist.some((item) => String(item.id) === String(movie.id))) return;

      setWatchlist((prev) => [...prev, movie]);

      apiAddToWatchlist(toApiMovie(movie)).catch((err) => {
        console.warn("Failed to sync watchlist item to backend:", err.message);
      });
    },
    [isAuthenticated, openAuthModal, watchlist],
  );

  const removeFromWatchlist = useCallback(
    (movieId) => {
      if (!requireAuth(isAuthenticated, openAuthModal)) return;

      setWatchlist((prev) =>
        prev.filter((movie) => String(movie.id) !== String(movieId)),
      );

      apiRemoveFromWatchlist(String(movieId)).catch((err) => {
        console.warn(
          "Failed to delete watchlist item from backend:",
          err.message,
        );
      });
    },
    [isAuthenticated, openAuthModal],
  );

  const toggleWatchlist = useCallback(
    (movie) => {
      if (!requireAuth(isAuthenticated, openAuthModal)) return;
      if (isInWatchlist(movie.id)) {
        removeFromWatchlist(movie.id);
      } else {
        addToWatchlist(movie);
      }
    },
    [addToWatchlist, isAuthenticated, isInWatchlist, openAuthModal, removeFromWatchlist],
  );

  const value = {
    favorites,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    isFavorite,
    watchlist,
    addToWatchlist,
    removeFromWatchlist,
    toggleWatchlist,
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