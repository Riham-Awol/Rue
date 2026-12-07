// OMDb — supplementary metadata (IMDb rating, awards, Rotten Tomatoes,
// Metacritic). https://www.omdbapi.com  — optional: failures never break a page.
import 'server-only';
import { config } from '../config';
import { cache, TTL } from '../cache';
import { fetchJson, buildUrl } from '../http';

const PROVIDER = 'OMDb';
const clean = (v) => (v && v !== 'N/A' ? v : null);

export const isOmdbConfigured = () => config.omdb.enabled;

export function normalizeOmdb(raw) {
  if (!raw || raw.Response === 'False') return null;
  const ratings = Object.fromEntries((raw.Ratings || []).map((r) => [r.Source, r.Value]));
  const imdbRating = clean(raw.imdbRating);
  return {
    imdbId: clean(raw.imdbID),
    imdbRating: imdbRating ? Number(imdbRating) : null,
    imdbVotes: clean(raw.imdbVotes),
    rottenTomatoes: ratings['Rotten Tomatoes'] || null,
    metacritic: ratings.Metacritic || null,
    awards: clean(raw.Awards),
    rated: clean(raw.Rated),
    released: clean(raw.Released),
    runtime: clean(raw.Runtime),
    director: clean(raw.Director),
    writer: clean(raw.Writer),
    actors: clean(raw.Actors),
    plot: clean(raw.Plot),
    boxOffice: clean(raw.BoxOffice),
    country: clean(raw.Country),
    language: clean(raw.Language),
  };
}

/** Returns normalized OMDb data, or null when unavailable/not configured. */
export async function getByImdbId(imdbId) {
  if (!config.omdb.enabled || !imdbId) return null;
  try {
    return await cache.wrap(`omdb:${imdbId}`, TTL.long, async () => {
      const url = buildUrl(config.omdb.baseUrl, '/', { i: imdbId, plot: 'full', apikey: config.omdb.apiKey });
      const raw = await fetchJson(PROVIDER, url, { revalidate: TTL.long, timeoutMs: 5000 });
      return normalizeOmdb(raw) ?? null;
    });
  } catch (err) {
    console.warn(`[omdb] lookup failed for ${imdbId}: ${err.message}`);
    return null;
  }
}
