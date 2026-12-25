import {
  getHistory as apiGetHistory,
  addToHistory as apiAddToHistory,
  clearHistory as apiClearHistory,
  removeFromHistory as apiRemoveFromHistory,
} from "../services/backend";

const STORAGE_KEY = "cinepulse_recently_watched";
const MAX_ITEMS = 20;

// Map frontend item -> backend API payload
function toApiHistoryItem(item) {
  return {
    movieId: String(item.id),
    title: item.title || item.name || "Untitled",
    posterPath: item.poster_path || item.posterPath || null,
    mediaType: item.mediaType || (item.first_air_date ? "tv" : "movie"),
  };
}

// Map backend item -> frontend item shape
function fromApiHistoryItem(item) {
  return {
    id: Number(item.movieId) || item.movieId,
    title: item.title,
    poster_path: item.posterPath || null,
    mediaType: item.mediaType || "movie",
    season: item.season || null,
    episode: item.episode || null,
    watchedAt: item.watchedAt ? new Date(item.watchedAt).getTime() : Date.now(),
  };
}

export function getRecentlyWatched() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Failed to read recently watched:", error);
    return [];
  }
}

// Call once on app startup (e.g., in App.jsx or Home.jsx) to sync from backend
export async function syncRecentlyWatchedFromBackend() {
  try {
    const data = await apiGetHistory();
    if (!Array.isArray(data?.items)) return getRecentlyWatched();

    const mapped = data.items.map(fromApiHistoryItem).slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
    window.dispatchEvent(new Event("recentlyWatchedUpdated"));
    return mapped;
  } catch (error) {
    console.warn(
      "Backend offline, using local recently watched:",
      error.message,
    );
    return getRecentlyWatched();
  }
}

export function addToRecentlyWatched(item) {
  try {
    const current = getRecentlyWatched();
    const mediaType = item.mediaType || (item.first_air_date ? "tv" : "movie");

    const filtered = current.filter(
      (existing) =>
        !(
          String(existing.id) === String(item.id) &&
          existing.mediaType === mediaType
        ),
    );

    const updated = [
      {
        id: item.id,
        title: item.title || item.name,
        poster_path: item.poster_path,
        mediaType,
        season: item.season || null,
        episode: item.episode || null,
        watchedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, MAX_ITEMS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("recentlyWatchedUpdated"));

    apiAddToHistory(toApiHistoryItem({ ...item, mediaType })).catch((err) => {
      console.warn("Failed to sync history item to backend:", err.message);
    });

    return updated;
  } catch (error) {
    console.error("Failed to save recently watched:", error);
    return [];
  }
}
export function clearRecentlyWatched() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event("recentlyWatchedUpdated"));

    apiClearHistory().catch((err) => {
      console.warn("Failed to clear history on backend:", err.message);
    });

    return [];
  } catch (error) {
    console.error("Failed to clear recently watched:", error);
    return [];
  }
}

export function removeFromRecentlyWatched(id) {
  try {
    const updated = getRecentlyWatched().filter(
      (item) => String(item.id) !== String(id),
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("recentlyWatchedUpdated"));

    apiRemoveFromHistory(String(id)).catch((err) => {
      console.warn("Failed to remove history item on backend:", err.message);
    });

    return updated;
  } catch (error) {
    console.error("Failed to remove item:", error);
    return [];
  }
}
