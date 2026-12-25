const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }

  return res.json();
}

// Watchlist
export const getWatchlist = () => request("/api/watchlist");
export const addToWatchlist = (movie) =>
  request("/api/watchlist", { method: "POST", body: JSON.stringify(movie) });
export const updateWatchlistItem = (movieId, updates) =>
  request(`/api/watchlist/${movieId}`, {
    method: "PUT",
    body: JSON.stringify(updates),
  });
export const removeFromWatchlist = (movieId) =>
  request(`/api/watchlist/${movieId}`, { method: "DELETE" });

// Favorites
export const getFavorites = () => request("/api/favorites");
export const addToFavorites = (movie) =>
  request("/api/favorites", { method: "POST", body: JSON.stringify(movie) });
export const removeFromFavorites = (movieId) =>
  request(`/api/favorites/${movieId}`, { method: "DELETE" });

// History (Recently Watched)
export const getHistory = () => request("/api/history");
export const addToHistory = (movie) =>
  request("/api/history", { method: "POST", body: JSON.stringify(movie) });
export const clearHistory = () => request("/api/history", { method: "DELETE" });
export const removeFromHistory = (movieId) =>
  request(`/api/history/${movieId}`, { method: "DELETE" });

// Holiday Mode Preferences
export const getPreferences = () => request("/api/preferences");
export const updatePreferences = (prefs) =>
  request("/api/preferences", { method: "PUT", body: JSON.stringify(prefs) });
