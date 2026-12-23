import "./css/App.css";
import { useState, useCallback } from "react";
import { Routes, Route } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import Home from "./pages/home";
import Favorites from "./pages/favorites";
import Watchlist from "./pages/watchlist";
import Anime from "./pages/Anime";
import NavBar from "./components/Navbar";
import SplashScreen from "./components/SplashScreen";
import { MovieProvider } from "./contexts/MovieContext";

function App() {
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem("hasSeenIntro")
  );

  const handleSplashFinish = useCallback(() => {
    sessionStorage.setItem("hasSeenIntro", "true");
    setShowSplash(false);
  }, []);

  return (
    <MovieProvider>
      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
      <NavBar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/anime" element={<Anime />} />
        </Routes>
      </main>
      <Analytics />
    </MovieProvider>
  );
}

export default App;
