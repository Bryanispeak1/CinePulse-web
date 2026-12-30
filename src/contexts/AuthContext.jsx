import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getAuthToken,
  getCurrentUser,
  login as apiLogin,
  setAuthToken,
  signup as apiSignup,
} from "../services/backend";

import { AuthContext } from "./authContextObject";

function emitAuthChange(detail) {
  window.dispatchEvent(new CustomEvent("cinepulse:auth-changed", { detail }));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getAuthToken());
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState("login"); // "login" | "signup"

  const openAuthModal = useCallback((mode = "login") => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const existingToken = getAuthToken();
    if (!existingToken) {
      setToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const data = await getCurrentUser();
      const nextUser = data?.user ?? data ?? null;
      setToken(existingToken);
      setUser(nextUser);
      emitAuthChange({ status: "restored", user: nextUser });
      return nextUser;
    } catch {
      setAuthToken(null);
      setToken(null);
      setUser(null);
      emitAuthChange({ status: "logged_out", user: null });
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

    useEffect(() => {
    const handleAuthUpdated = () => {
      refreshUser();
    };

    window.addEventListener("cinepulse:auth-updated", handleAuthUpdated);
    return () => {
      window.removeEventListener("cinepulse:auth-updated", handleAuthUpdated);
    };
  }, [refreshUser]);

  useEffect(() => {
    const existingToken = getAuthToken();
    if (!existingToken) {
      queueMicrotask(() => {
        setToken(null);
        setUser(null);
        setLoading(false);
      });
      return;
    }

    let cancelled = false;

    getCurrentUser()
      .then((data) => {
        if (cancelled) return;
        const nextUser = data?.user ?? data ?? null;
        setToken(existingToken);
        setUser(nextUser);
        emitAuthChange({ status: "restored", user: nextUser });
      })
      .catch(() => {
        if (cancelled) return;
        setAuthToken(null);
        setToken(null);
        setUser(null);
        emitAuthChange({ status: "logged_out", user: null });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const applySession = useCallback((payload, status) => {
    const nextToken = payload?.token || null;
    const nextUser = payload?.user ?? null;
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    emitAuthChange({ status, user: nextUser });
    return nextUser;
  }, []);

  const loginUser = useCallback(
    async (credentials) => {
      const payload = await apiLogin(credentials);
      const nextUser = applySession(payload, "login");
      setAuthModalOpen(false);
      return nextUser;
    },
    [applySession],
  );

  const signupUser = useCallback(
    async (details) => {
      const payload = await apiSignup(details);
      const nextUser = applySession(payload, "signup");
      setAuthModalOpen(false);
      return nextUser;
    },
    [applySession],
  );

  const logoutUser = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    emitAuthChange({ status: "logout", user: null });
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      setAuthModalMode,
      refreshUser,
      loginUser,
      signupUser,
      logoutUser,
    }),
    [
      user,
      token,
      loading,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      refreshUser,
      loginUser,
      signupUser,
      logoutUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
