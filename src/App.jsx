import "./css/App.css";
import { useState, useCallback } from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/home";
import Favorites from "./pages/favorites";
import Watchlist from "./pages/watchlist";
import Anime from "./pages/Anime";
import NavBar from "./components/Navbar";
import SplashScreen from "./components/SplashScreen";
import AuthModal from "./components/AuthModal";
import { AuthProvider } from "./contexts/AuthContext";
import { MovieProvider } from "./contexts/MovieContext";
import SharedWatchlist from "./pages/SharedWatchlist";
import { useEffect } from "react";

function App() {
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem("hasSeenIntro"),
  );

  const handleSplashFinish = useCallback(() => {
    sessionStorage.setItem("hasSeenIntro", "true");
    setShowSplash(false);
  }, []);


  useEffect(() => {
  const hash = window.location.hash;
  if (hash) {
    const params = new URLSearchParams(hash.slice(1));
    const authToken = params.get("authToken");

    if (authToken) {
      localStorage.setItem("token", authToken);
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
      // Call your existing setToken(authToken) / fetchMe(authToken) helper here
    }
  }

  const searchParams = new URLSearchParams(window.location.search);
  const authError = searchParams.get("authError");
  if (authError) {
    // Surface a friendly message in your auth modal/toast
    console.warn("Google OAuth error:", authError);
    searchParams.delete("authError");
    const nextQuery = searchParams.toString();
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (nextQuery ? `?${nextQuery}` : "")
    );
  }
}, []);

  return (
    <AuthProvider>
      <MovieProvider>
        {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
        <NavBar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/anime" element={<Anime />} />
            <Route path="/shared/:code" element={<SharedWatchlist />} />
          </Routes>
        </main>
        <AuthModal />
      </MovieProvider>
    </AuthProvider>
  );
}

export default App;
