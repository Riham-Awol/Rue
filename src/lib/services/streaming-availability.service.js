// Combines Watchmode (direct provider deep-links) with TMDB's watch-provider
// data (sourced from JustWatch) for ONE region. Never substitutes another
// country's results: other regions are only listed as information.
import 'server-only';
import { cache, TTL } from '../cache';
import { regionName } from '../regions';
import { tmdbImage } from '../images';
import * as watchmode from './watchmode.service';
import * as tmdb from './tmdb.service';

const TMDB_CATEGORY = { flatrate: 'subscription', free: 'free', ads: 'free', rent: 'rent', buy: 'buy' };
export const CATEGORY_ORDER = ['subscription', 'free', 'tv_provider', 'rent', 'buy', 'other'];

export function normalizeTmdbProviders(regionData, region) {
  if (!regionData) return [];
  const out = [];
  for (const [field, category] of Object.entries(TMDB_CATEGORY)) {
    for (const p of regionData[field] || []) {
      out.push({
        providerId: `tmdb-${p.provider_id}`,
        name: p.provider_name,
        logo: tmdbImage(p.logo_path, 'w92'),
        category,
        // TMDB/JustWatch only exposes a per-title page that links out to providers
        url: regionData.link || null,
        price: null,
        format: null,
        region,
        source: 'tmdb',
        withAds: field === 'ads',
      });
    }
  }
  return out;
}

const normName = (n) =>
  String(n)
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/[^a-z0-9]/g, '');

/** Merge provider lists; Watchmode wins (it has direct deep links). */
export function mergeProviders(primary, secondary) {
  const seen = new Set(primary.map((p) => `${normName(p.name)}:${p.category}`));
  const merged = [...primary];
  for (const p of secondary) {
    const k = `${normName(p.name)}:${p.category}`;
    if (!seen.has(k)) {
      seen.add(k);
      merged.push(p);
    }
  }
  return merged.sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name),
  );
}

function statusFromError(err) {
  if (err?.code === 'PROVIDER_NOT_CONFIGURED') return 'not_configured';
  return 'error';
}

export async function getAvailability({ mediaType, tmdbId, region }) {
  region = region.toUpperCase();
  return cache.wrap(`avail:${mediaType}:${tmdbId}:${region}`, TTL.medium, async () => {
    const [wm, tm] = await Promise.allSettled([
      watchmode.getSources(mediaType, tmdbId, region),
      tmdb.getWatchProviders(mediaType, tmdbId),
    ]);

    const sources = {};
    let wmProviders = [];
    if (wm.status === 'fulfilled') {
      wmProviders = wm.value.providers;
      sources.watchmode = { status: wmProviders.length ? 'ok' : 'no_data', count: wmProviders.length };
    } else {
      sources.watchmode = { status: statusFromError(wm.reason), count: 0 };
    }

    let tmProviders = [];
    let otherRegions = [];
    let justWatchLink = null;
    if (tm.status === 'fulfilled') {
      const all = tm.value || {};
      tmProviders = normalizeTmdbProviders(all[region], region);
      justWatchLink = all[region]?.link || null;
      otherRegions = Object.keys(all)
        .filter((r) => r !== region)
        .sort();
      sources.tmdb = { status: tmProviders.length ? 'ok' : 'no_data', count: tmProviders.length };
    } else {
      sources.tmdb = { status: statusFromError(tm.reason), count: 0 };
    }

    const providers = mergeProviders(wmProviders, tmProviders);
    const anySourceWorked = Object.values(sources).some((s) => s.status === 'ok' || s.status === 'no_data');
    const name = regionName(region);

    let message;
    if (providers.length) {
      message = `Legal viewing options in ${name}.`;
    } else if (!anySourceWorked) {
      message = `Streaming availability for ${name} could not be retrieved right now.`;
    } else {
      message = `No legal streaming, rental or purchase options were found for ${name}. Availability data for this region may be limited.`;
    }

    return {
      region,
      regionName: name,
      available: providers.length > 0,
      providers,
      sources,
      message,
      justWatchLink,
      otherRegions: otherRegions.map((code) => ({ code, name: regionName(code) })),
      retrievedAt: new Date().toISOString(),
    };
  });
}
