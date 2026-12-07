// Watchmode — legal streaming availability. https://api.watchmode.com
import 'server-only';
import { config } from '../config';
import { cache, TTL } from '../cache';
import { fetchJson, buildUrl } from '../http';
import { ProviderNotConfiguredError } from '../errors';

const PROVIDER = 'Watchmode';
export const isWatchmodeConfigured = () => config.watchmode.enabled;

const TYPE_MAP = { sub: 'subscription', rent: 'rent', buy: 'buy', free: 'free', tve: 'tv_provider' };
const FORMAT_RANK = { '4K': 3, HD: 2, SD: 1 };

async function wmGet(path, params = {}, ttl = TTL.medium) {
  if (!config.watchmode.enabled) throw new ProviderNotConfiguredError(PROVIDER);
  const url = buildUrl(config.watchmode.baseUrl, path, { ...params, apiKey: config.watchmode.apiKey });
  const key = `wm:${path}?${new URLSearchParams(params)}`;
  return cache.wrap(key, ttl, () => fetchJson(PROVIDER, url, { revalidate: ttl, timeoutMs: 7000 }));
}

/** Map a TMDB id to Watchmode's internal title id (null if unknown). */
export async function findTitleId(mediaType, tmdbId) {
  const data = await wmGet(
    '/search/',
    { search_field: mediaType === 'tv' ? 'tmdb_tv_id' : 'tmdb_movie_id', search_value: tmdbId },
    TTL.long,
  );
  return data?.title_results?.[0]?.id ?? null;
}

/** Provider catalog (names + logos), keyed by source id. */
export async function getSourceCatalog() {
  const data = await wmGet('/sources/', {}, TTL.long);
  return Object.fromEntries((Array.isArray(data) ? data : []).map((s) => [s.id, s]));
}

export function normalizeWatchmodeSources(sources, catalog = {}) {
  const byKey = new Map();
  for (const s of sources || []) {
    const category = TYPE_MAP[s.type] || 'other';
    const key = `${s.source_id}:${category}`;
    const current = byKey.get(key);
    const candidate = {
      providerId: `wm-${s.source_id}`,
      name: s.name || catalog[s.source_id]?.name || 'Unknown provider',
      logo: catalog[s.source_id]?.logo_100px || null,
      category,
      url: s.web_url || null,
      price: typeof s.price === 'number' ? s.price : null,
      format: s.format || null,
      region: s.region || null,
      seasons: s.seasons ?? null,
      episodes: s.episodes ?? null,
      source: 'watchmode',
    };
    if (!current || (FORMAT_RANK[candidate.format] || 0) > (FORMAT_RANK[current.format] || 0)) {
      byKey.set(key, candidate);
    }
  }
  return [...byKey.values()];
}

/** Legal sources for a title in a region. Throws when not configured. */
export async function getSources(mediaType, tmdbId, region) {
  const titleId = await findTitleId(mediaType, tmdbId);
  if (!titleId) return { titleId: null, providers: [] };
  const [sources, catalog] = await Promise.all([
    wmGet(`/title/${titleId}/sources/`, { regions: region }, TTL.medium),
    getSourceCatalog().catch(() => ({})),
  ]);
  const inRegion = (Array.isArray(sources) ? sources : []).filter((s) => !s.region || s.region === region);
  return { titleId, providers: normalizeWatchmodeSources(inRegion, catalog) };
}
