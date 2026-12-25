import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/useAuth";
import {
  getFavorites,
  getHistory,
  getPreferences,
  getWatchlist,
} from "../services/backend";

const LOCAL_CACHE_KEYS = [
  "cinepulse_recently_watched",
  "cinepulse_watchlist",
  "cinepulse_favorites",
  "cinepulse_preferences",
  "favorites",
  "watchlist",
];

function clearCachedUserData() {
  for (const key of LOCAL_CACHE_KEYS) {
    localStorage.removeItem(key);
  }
}

async function fetchCloudSnapshot() {
  const [watchlist, favorites, history, preferences] = await Promise.all([
    getWatchlist(),
    getFavorites(),
    getHistory(),
    getPreferences(),
  ]);
  return { watchlist, favorites, history, preferences };
}

export function useCloudSync(onSynced, onCleared) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const onSyncedRef = useRef(onSynced);
  const onClearedRef = useRef(onCleared);
  useEffect(() => {
    onSyncedRef.current = onSynced;
    onClearedRef.current = onCleared;
  }, [onSynced, onCleared]);

  const syncNow = useCallback(async () => {
    if (!isAuthenticated) {
      clearCachedUserData();
      onClearedRef.current?.();
      return null;
    }

    setSyncing(true);
    setSyncError(null);
    try {
      const snapshot = await fetchCloudSnapshot();
      onSyncedRef.current?.(snapshot);
      setLastSyncedAt(new Date().toISOString());
      return snapshot;
    } catch (err) {
      setSyncError(err?.message || "Failed to sync cloud data");
      return null;
    } finally {
      setSyncing(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    if (!isAuthenticated) {
      clearCachedUserData();
      queueMicrotask(() => {
        if (!cancelled) onClearedRef.current?.();
      });
      return () => {
        cancelled = true;
      };
    }

    Promise.resolve().then(async () => {
      if (cancelled) return;
      setSyncing(true);
      setSyncError(null);
      try {
        const snapshot = await fetchCloudSnapshot();
        if (cancelled) return;
        onSyncedRef.current?.(snapshot);
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        if (cancelled) return;
        setSyncError(err?.message || "Failed to sync cloud data");
      } finally {
        if (!cancelled) setSyncing(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    function handleAuthChanged(event) {
      const status = event?.detail?.status;
      if (status === "login" || status === "signup" || status === "restored") {
        void syncNow();
      } else if (status === "logout" || status === "logged_out") {
        clearCachedUserData();
        onClearedRef.current?.();
      }
    }

    window.addEventListener("cinepulse:auth-changed", handleAuthChanged);
    return () =>
      window.removeEventListener("cinepulse:auth-changed", handleAuthChanged);
  }, [syncNow]);

  return { syncing, lastSyncedAt, syncError, syncNow };
}
