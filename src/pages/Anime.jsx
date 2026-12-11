import { useEffect, useState } from "react";
import {
  fetchAnimeCatalog,
  fetchJikanFallbackOrSearch,
  fetchAnimeEpisodes,
} from "../services/animeApi";
import "../css/Anime.css";

export default function Anime() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [animeList, setAnimeList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedAnime, setSelectedAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);

  // Debounce search typing by 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  // Load popular or searched anime from AniList, with Jikan fallback
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadAnime() {
      setLoading(true);
      setError(null);

      try {
        const results = await fetchAnimeCatalog({
          search: debouncedQuery,
          signal: controller.signal,
        });
        if (!active) return;

        if (results.length > 0) {
          setAnimeList(results);
        } else {
          const fallback = await fetchJikanFallbackOrSearch(
            debouncedQuery,
            18,
            controller.signal,
          );
          if (active) setAnimeList(fallback);
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        try {
          const fallback = await fetchJikanFallbackOrSearch(
            debouncedQuery,
            18,
            controller.signal,
          );
          if (active) setAnimeList(fallback);
        } catch (fallbackErr) {
          if (fallbackErr.name === "AbortError") return;
          if (active) setError(err.message || "Failed to load anime.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAnime();
    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery]);

  // Load episodes from Jikan whenever an anime is selected
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadEpisodes() {
      if (!selectedAnime?.malId) {
        setEpisodes([]);
        return;
      }

      setLoadingEpisodes(true);
      try {
        const epList = await fetchAnimeEpisodes(
          selectedAnime.malId,
          1,
          controller.signal,
        );
        if (active) setEpisodes(epList);
      } catch (err) {
        if (err.name === "AbortError") return;
        if (active) setEpisodes([]);
      } finally {
        if (active) setLoadingEpisodes(false);
      }
    }

    loadEpisodes();
    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedAnime?.malId]);

  return (
    <>
      <div className="anime-page">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search anime (e.g., Frieren, Blue Box, Demon Slayer)..."
        />

        {loading && <p>Loading anime...</p>}
        {error && <p>{error}</p>}

        {!loading && !error && (
          <div className="anime-grid">
            {animeList.map((anime) => (
              <div
                key={`${anime.source}-${anime.id}`}
                className="anime-card"
                onClick={() => setSelectedAnime(anime)}
              >
                {anime.cover && <img src={anime.cover} alt={anime.title} />}
                <h3>{anime.title}</h3>
                <div className="anime-card-meta">
                  <span>★ {anime.score}</span>
                  {anime.episodes && <span>{anime.episodes} eps</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedAnime && (
        <div
          className="anime-modal-backdrop"
          onClick={() => setSelectedAnime(null)}
        >
          <div className="anime-details" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="anime-close-btn"
              onClick={() => setSelectedAnime(null)}
            >
              ✕ Close
            </button>
            <h2>{selectedAnime.title}</h2>
            <p className="anime-synopsis">{selectedAnime.synopsis}</p>

            <h3>Episodes</h3>
            {loadingEpisodes ? (
              <p>Loading episodes...</p>
            ) : episodes.length === 0 ? (
              <p>No episodes available.</p>
            ) : (
              <ul className="episode-list">
                {episodes.map((ep) => (
                  <li key={ep.number}>
                    <strong>Episode {ep.number}</strong> {ep.title}
                    {ep.aired && <span> ({ep.aired})</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  );
}
