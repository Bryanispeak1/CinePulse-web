import { useEffect, useState } from "react";

function SplashScreen({ onFinish }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // Start fading out at 2.1s
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 2100);

    // Unmount completely at 2.6s
    const removeTimer = setTimeout(() => {
      if (onFinish) onFinish();
    }, 2600);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [onFinish]);

  return (
    <div className={`splash-screen ${fading ? "splash-fade-out" : ""}`}>
      <div className="splash-content">
        <div className="splash-pulse-ring" />
        <h1 className="splash-logo">CinePulse</h1>
        <p className="splash-tagline">Discover Movies & Anime</p>
        <div className="splash-loader">
          <div className="splash-loader-bar" />
        </div>
      </div>
    </div>
  );
}

export default SplashScreen;