import { useEffect, useState, useCallback, useRef } from "react";

const PREVIEW_LIMIT_SECONDS = 30;
const PREVIEW_LIMIT_MS = PREVIEW_LIMIT_SECONDS * 1000;

export function usePreviewGate({
  isAuthenticated,
  openAuthModal,
  active = false,
  mediaKey = null,
  onExpire,
}) {
  const [previewLocked, setPreviewLocked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(PREVIEW_LIMIT_SECONDS);
  const expiresAtRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated) {
      setPreviewLocked(false);
      setSecondsLeft(PREVIEW_LIMIT_SECONDS);
      expiresAtRef.current = null;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    setPreviewLocked(false);
    setSecondsLeft(PREVIEW_LIMIT_SECONDS);
    expiresAtRef.current = null;
  }, [mediaKey]);

  useEffect(() => {
    if (isAuthenticated || !active) {
      expiresAtRef.current = null;
      return;
    }

    if (!expiresAtRef.current) {
      expiresAtRef.current = Date.now() + PREVIEW_LIMIT_MS;
    }

    const tick = () => {
      const remainingMs = Math.max(0, expiresAtRef.current - Date.now());
      const nextSeconds = Math.ceil(remainingMs / 1000);
      setSecondsLeft(nextSeconds);

      if (remainingMs <= 0) {
        expiresAtRef.current = null;
        setPreviewLocked(true);
        onExpire?.();
        openAuthModal?.("login");
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [active, isAuthenticated, mediaKey, onExpire, openAuthModal]);

  const resetPreviewGate = useCallback(() => {
    setPreviewLocked(false);
    setSecondsLeft(PREVIEW_LIMIT_SECONDS);
    expiresAtRef.current = null;
  }, []);

  return { previewLocked, secondsLeft, resetPreviewGate };
}