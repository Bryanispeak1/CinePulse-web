const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:10000";
const TOKEN_KEY = "cinepulse_auth_token";
export const getAuthToken = () => localStorage.getItem(TOKEN_KEY);
export const setAuthToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

async function request(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }

  return res.json();
}

// Auth
export const signup = (payload) =>
  request("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const login = (payload) =>
  request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const getCurrentUser = () => request("/api/auth/me");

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


export async function requestPasswordReset(email) {
  const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Failed to request reset.");
  return data;
}

export async function resetPassword(token, newPassword) {
  const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, newPassword }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Failed to reset password.");
  return data;
}
