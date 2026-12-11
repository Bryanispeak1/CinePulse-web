const ANILIST_URL = "https://graphql.anilist.co";
const JIKAN_URL = "https://api.jikan.moe/v4";

function normalizeAniListItem(item) {
  return {
    id: item.id,
    malId: item.idMal ?? null,
    source: "anilist",
    title: item.title?.english || item.title?.romaji || "Untitled Anime",
    cover: item.coverImage?.extraLarge || item.coverImage?.large || "",
    episodes: item.episodes ?? null,
    score: item.averageScore ? (item.averageScore / 10).toFixed(1) : "N/A",
    synopsis: item.description || "No synopsis available.",
  };
}

function normalizeJikanItem(item) {
  return {
    id: item.mal_id,
    malId: item.mal_id,
    source: "jikan",
    title: item.title_english || item.title || "Untitled Anime",
    cover:
      item.images?.jpg?.large_image_url ||
      item.images?.jpg?.image_url ||
      "",
    episodes: item.episodes ?? null,
    score: item.score ?? "N/A",
    synopsis: item.synopsis || "No synopsis available.",
  };
}

export async function fetchAnimeCatalog({ search = "", page = 1, perPage = 18, signal } = {}) {
  const trimmed = search.trim();
  const hasSearch = Boolean(trimmed);

  const query = `
    query ($page: Int, $perPage: Int${hasSearch ? ", $search: String" : ""}) {
      Page(page: $page, perPage: $perPage) {
        media(
          type: ANIME
          sort: POPULARITY_DESC
          ${hasSearch ? "search: $search" : ""}
        ) {
          id
          idMal
          episodes
          averageScore
          description(asHtml: false)
          title {
            english
            romaji
          }
          coverImage {
            large
            extraLarge
          }
        }
      }
    }
  `;

  const variables = hasSearch
    ? { page, perPage, search: trimmed }
    : { page, perPage };

  const response = await fetch(ANILIST_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`AniList error (${response.status})`);
  }

  const json = await response.json();
  const list = json?.data?.Page?.media ?? [];
  return list.map(normalizeAniListItem);
}

export async function fetchJikanFallbackOrSearch(search = "", limit = 18, signal) {
  const trimmed = search.trim();
  const url = trimmed
    ? `${JIKAN_URL}/anime?q=${encodeURIComponent(trimmed)}&limit=${limit}&sfw=true`
    : `${JIKAN_URL}/top/anime?limit=${limit}&sfw=true`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Jikan error (${response.status})`);
  }

  const json = await response.json();
  return (json?.data ?? []).map(normalizeJikanItem);
}

export async function fetchAnimeEpisodes(malId, page = 1, signal) {
  if (!malId) return [];

  const response = await fetch(`${JIKAN_URL}/anime/${malId}/episodes?page=${page}`, { signal });
  if (!response.ok) {
    throw new Error(`Jikan episodes error (${response.status})`);
  }

  const json = await response.json();
  return (json?.data ?? []).map((ep) => ({
    number: ep.episode,
    title: ep.title || `Episode ${ep.episode}`,
    aired: ep.aired ? ep.aired.slice(0, 10) : null,
    filler: Boolean(ep.filler),
    recap: Boolean(ep.recap),
  }));
}