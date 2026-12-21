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
      setDebouncedQuery(query.trim());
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
    if (!selectedAnime?.malId) return;

    const controller = new AbortController();
    let active = true;

    async function loadEpisodes() {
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

  const handleOpenAnime = (anime) => {
    setEpisodes([]);
    setSelectedAnime(anime);
  };

  const handleCloseModal = () => {
    setSelectedAnime(null);
    setEpisodes([]);
  };

  return (
    <>
      <div className="anime-page">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search anime (e.g., Frieren, Blue Box, Demon Slayer)..."
          aria-label="Search anime"
        />

        {loading && <div className="loading">Loading anime...</div>}
        {error && <div className="error-message">{error}</div>}

        {!loading && !error && animeList.length === 0 && (
          <div className="empty-state">
            {debouncedQuery
              ? `No anime found for "${debouncedQuery}". Try another title.`
              : "No anime available right now."}
          </div>
        )}

        {!loading && !error && animeList.length > 0 && (
          <div className="anime-grid">
            {animeList.map((anime) => (
              <div
                key={`${anime.source}-${anime.id}`}
                className="anime-card"
                onClick={() => handleOpenAnime(anime)}
              >
                {anime.cover && <img src={anime.cover} alt={anime.title} />}
                <h3>{anime.title}</h3>
                <div className="anime-card-meta">
                  <span>★ {anime.score ?? "—"}</span>
                  {anime.episodes && <span>{anime.episodes} eps</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedAnime && (
        <div className="anime-modal-backdrop" onClick={handleCloseModal}>
          <div className="anime-details" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="anime-close-btn"
              onClick={handleCloseModal}
              aria-label="Close anime details"
            >
              ✕
            </button>
            <h2>{selectedAnime.title}</h2>
            {selectedAnime.synopsis && (
              <p className="anime-synopsis">{selectedAnime.synopsis}</p>
            )}

            <h3>Episodes</h3>
            {loadingEpisodes ? (
              <p>Loading episodes...</p>
            ) : episodes.length === 0 ? (
              <p>No episodes available.</p>
            ) : (
              <ul className="episode-list">
                {episodes.map((ep) => (
                  <li key={ep.number}>
                    <strong>Episode {ep.number}</strong>
                    {ep.title ? ` — ${ep.title}` : ""}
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
