const STORAGE_KEY = "cinepulse_recently_watched";
const MAX_ITEMS = 20;

export function getRecentlyWatched() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Failed to read recently watched:", error);
    return [];
  }
}

export function addToRecentlyWatched(item) {
  try {
    const current = getRecentlyWatched();
    const filtered = current.filter(
      (existing) =>
        !(existing.id === item.id && existing.mediaType === item.mediaType),
    );

    const updated = [
      {
        id: item.id,
        title: item.title || item.name,
        poster_path: item.poster_path,
        mediaType: item.mediaType || (item.first_air_date ? "tv" : "movie"),
        season: item.season || null,
        episode: item.episode || null,
        watchedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, MAX_ITEMS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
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
    return [];
  } catch (error) {
    console.error("Failed to clear recently watched:", error);
    return [];
  }
}

export function removeFromRecentlyWatched(id) {
  try {
    const updated = getRecentlyWatched().filter((item) => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("recentlyWatchedUpdated"));
    return updated;
  } catch (error) {
    console.error("Failed to remove item:", error);
    return [];
  }
}
