const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

export const API_BASE =
  import.meta.env.VITE_API_URL || "https://cinepulse-backend-ehns.onrender.com";

export const getPopularMovies = async (signal) => {
  const response = await fetch(`${BASE_URL}/movie/popular?api_key=${API_KEY}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(`TMDB error: ${response.status}`);
  }
  const data = await response.json();
  return data.results || [];
};

export const searchMovies = async (query, signal) => {
  const response = await fetch(
    `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`TMDB error: ${response.status}`);
  }
  const data = await response.json();
  return data.results || [];
};