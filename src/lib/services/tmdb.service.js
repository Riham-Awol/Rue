// TMDB — primary catalog provider. https://developer.themoviedb.org
import 'server-only';
import { config } from '../config';
import { cache, TTL } from '../cache';
import { fetchJson, buildUrl } from '../http';
import { ProviderNotConfiguredError } from '../errors';
import {
  normalizeList,
  normalizeMovieDetails,
  normalizeTvDetails,
  normalizeSeason,
  normalizeCredits,
  normalizeVideos,
  normalizePersonDetails,
} from './normalize';

const PROVIDER = 'TMDB';
const DEFAULT_LANGUAGE = 'en-US';

export const isTmdbConfigured = () => config.tmdb.enabled;

async function tmdbGet(path, params = {}, ttl = TTL.medium) {
  if (!config.tmdb.enabled) throw new ProviderNotConfiguredError(PROVIDER);
  const query = { language: DEFAULT_LANGUAGE, ...params };
  const headers = {};
  if (config.tmdb.readToken) headers.Authorization = `Bearer ${config.tmdb.readToken}`;
  else query.api_key = config.tmdb.apiKey;

  const url = buildUrl(config.tmdb.baseUrl, path, query);
  const cacheKey = `tmdb:${path}?${new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
  )}`;
  return cache.wrap(cacheKey, ttl, () => fetchJson(PROVIDER, url, { headers, revalidate: ttl }));
}

const today = () => new Date().toISOString().slice(0, 10);
const daysFromNow = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

// ── Lists ────────────────────────────────────────────────────────────
export async function getTrending({ mediaType = 'all', window = 'week', page = 1 } = {}) {
  const data = await tmdbGet(`/trending/${mediaType}/${window}`, { page }, TTL.short);
  return normalizeList(data, mediaType === 'all' ? undefined : mediaType);
}

const MOVIE_LISTS = new Set(['popular', 'top_rated', 'now_playing']);
export async function getMovieList(list, { page = 1 } = {}) {
  if (list === 'upcoming') return getUpcomingMovies({ page });
  if (!MOVIE_LISTS.has(list)) throw new Error(`Unknown movie list ${list}`);
  return normalizeList(await tmdbGet(`/movie/${list}`, { page }, TTL.medium), 'movie');
}

/** Genuinely upcoming titles (TMDB's /upcoming can include already released films). */
export async function getUpcomingMovies({ page = 1 } = {}) {
  const data = await tmdbGet(
    '/discover/movie',
    {
      page,
      sort_by: 'popularity.desc',
      'primary_release_date.gte': daysFromNow(1),
      'primary_release_date.lte': daysFromNow(180),
      with_release_type: '2|3',
      include_adult: false,
    },
    TTL.medium,
  );
  return normalizeList(data, 'movie');
}

const TV_LISTS = new Set(['popular', 'top_rated', 'on_the_air', 'airing_today']);
export async function getTvList(list, { page = 1 } = {}) {
  if (!TV_LISTS.has(list)) throw new Error(`Unknown tv list ${list}`);
  return normalizeList(await tmdbGet(`/tv/${list}`, { page }, TTL.medium), 'tv');
}

// ── Discover ─────────────────────────────────────────────────────────
export async function discover(mediaType, f = {}) {
  const isTv = mediaType === 'tv';
  const dateField = isTv ? 'first_air_date' : 'primary_release_date';
  const params = {
    page: f.page || 1,
    sort_by: f.sort || 'popularity.desc',
    include_adult: false,
    with_genres: f.genres,
    'vote_average.gte': f.minRating,
    'vote_count.gte': f.minVotes ?? (f.sort?.startsWith('vote_average') ? 200 : undefined),
    with_original_language: f.language,
    [`${dateField}.gte`]: f.releaseFrom,
    [`${dateField}.lte`]: f.releaseTo,
    // e.g. 'free|ads' — titles on free / ad-supported services in `watchRegion`
    with_watch_monetization_types: f.monetization,
    watch_region: f.monetization || f.providers ? f.watchRegion : undefined,
    with_watch_providers: f.providers,
  };
  if (f.year) params[isTv ? 'first_air_date_year' : 'primary_release_year'] = f.year;
  return normalizeList(await tmdbGet(`/discover/${mediaType}`, params, TTL.medium), mediaType);
}

// ── Details ──────────────────────────────────────────────────────────
export async function getMovieDetails(id) {
  const raw = await tmdbGet(
    `/movie/${id}`,
    { append_to_response: 'credits,videos,release_dates,external_ids,recommendations,similar' },
    TTL.medium,
  );
  return normalizeMovieDetails(raw);
}

export async function getMovieCredits(id) {
  return normalizeCredits(await tmdbGet(`/movie/${id}/credits`, {}, TTL.long), { castLimit: 100 });
}

export async function getMovieVideos(id) {
  // include English + language-neutral videos
  return normalizeVideos(await tmdbGet(`/movie/${id}/videos`, { include_video_language: 'en,null' }, TTL.long));
}

export async function getRecommendations(mediaType, id, { page = 1 } = {}) {
  return normalizeList(await tmdbGet(`/${mediaType}/${id}/recommendations`, { page }, TTL.long), mediaType);
}

export async function getSimilar(mediaType, id, { page = 1 } = {}) {
  return normalizeList(await tmdbGet(`/${mediaType}/${id}/similar`, { page }, TTL.long), mediaType);
}

export async function getTvDetails(id) {
  const raw = await tmdbGet(
    `/tv/${id}`,
    { append_to_response: 'credits,videos,external_ids,content_ratings,recommendations,similar' },
    TTL.medium,
  );
  return normalizeTvDetails(raw);
}

export async function getTvVideos(id) {
  return normalizeVideos(await tmdbGet(`/tv/${id}/videos`, { include_video_language: 'en,null' }, TTL.long));
}

export async function getTvSeason(id, seasonNumber) {
  return normalizeSeason(await tmdbGet(`/tv/${id}/season/${seasonNumber}`, {}, TTL.medium), Number(id));
}

export async function getPerson(id) {
  return normalizePersonDetails(await tmdbGet(`/person/${id}`, { append_to_response: 'combined_credits' }, TTL.long));
}

/** Raw TMDB (JustWatch-sourced) watch providers for every region. */
export async function getWatchProviders(mediaType, id) {
  const data = await tmdbGet(`/${mediaType}/${id}/watch/providers`, {}, TTL.medium);
  return data?.results || {};
}

// ── Search ───────────────────────────────────────────────────────────
export async function search(kind, { q, page = 1, year } = {}) {
  const params = { query: q, page, include_adult: false };
  if (year && kind === 'movie') params.primary_release_year = year;
  if (year && kind === 'tv') params.first_air_date_year = year;
  const data = await tmdbGet(`/search/${kind}`, params, TTL.short);
  return normalizeList(data, kind === 'multi' ? undefined : kind);
}

// ── Reference data ───────────────────────────────────────────────────
export async function getGenres(mediaType = 'movie') {
  const data = await tmdbGet(`/genre/${mediaType}/list`, {}, TTL.long);
  return data?.genres || [];
}

export async function getAllGenres() {
  const [movie, tv] = await Promise.all([getGenres('movie'), getGenres('tv')]);
  return { movie, tv };
}

export async function getLanguages() {
  const data = await tmdbGet('/configuration/languages', {}, TTL.day);
  return (Array.isArray(data) ? data : [])
    .map((l) => ({ code: l.iso_639_1, name: l.english_name }))
    .filter((l) => l.code && l.name && l.name !== 'No Language')
    .sort((a, b) => a.name.localeCompare(b.name));
}

export { today };
