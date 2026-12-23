import { useEffect, useState } from "react";

const SPLASH_FLAKES = [
  { left: "10%", top: "16%", size: 4, delay: "0s" },
  { left: "24%", top: "11%", size: 3, delay: "0.4s" },
  { left: "76%", top: "15%", size: 5, delay: "0.2s" },
  { left: "88%", top: "28%", size: 3, delay: "0.7s" },
  { left: "16%", top: "78%", size: 4, delay: "0.5s" },
  { left: "82%", top: "74%", size: 4, delay: "0.3s" },
];

function SplashScreen({ onFinish }) {
  const [fading, setFading] = useState(false);

  const isFestive = (() => {
    try {
      const saved = localStorage.getItem("cinepulse_festive_mode");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  })();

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
    <div
      className={`splash-screen ${isFestive ? "splash-festive" : ""} ${
        fading ? "splash-fade-out" : ""
      }`}
    >
      {isFestive && (
        <div className="splash-flakes" aria-hidden="true">
          {SPLASH_FLAKES.map((flake, i) => (
            <span
              key={i}
              className="splash-flake"
              style={{
                left: flake.left,
                top: flake.top,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDelay: flake.delay,
              }}
            />
          ))}
        </div>
      )}

      <div className="splash-content">
        <div className="splash-pulse-ring" />
        {isFestive && (
          <div className="splash-festive-pill">❄ Holiday Edition</div>
        )}
        <h1 className="splash-logo">CinePulse</h1>
        <p className="splash-tagline">
          {isFestive
            ? "Discover Movies & Anime • Season’s Greetings"
            : "Discover Movies & Anime"}
        </p>
        <div className="splash-loader">
          <div className="splash-loader-bar" />
        </div>
      </div>
    </div>
  );
}

export default SplashScreen;
