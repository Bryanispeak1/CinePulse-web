export function requireAuth(isAuthenticated, openAuthModal, onAllowed) {
  if (!isAuthenticated) {
    openAuthModal("login");
    return false;
  }
  if (typeof onAllowed === "function") {
    onAllowed();
  }
  return true;
}