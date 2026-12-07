// Rule-based personalisation on top of TMDB recommendations.
//
//  1. Seeds = titles the user favourited, rated, watched or saved, weighted:
//       favourite 3 · rating (r-5, i.e. 10★ → 5, 6★ → 1) · watched 1.5 · watchlist 1
//     Titles rated ≤ 4 become *negative* genre signals instead of seeds.
//  2. Candidates = TMDB recommendations for the strongest seeds, scored by
//       Σ seedWeight × rankDecay + genreAffinity + quality bonus
//  3. Anything the user already watched/favourited/listed is excluded.
//  4. Cold start: favourite genres → discover; nothing at all → trending.
import 'server-only';
import { prisma } from '../prisma';
import { cache, TTL } from '../cache';
import * as tmdb from './tmdb.service';

const MAX_SEEDS = 6;

const asIds = (v) => (Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : []);
const keyOf = (mediaType, id) => `${mediaType}:${id}`;

/** Build weighted seeds, genre affinity and exclusion set from a user's library. */
export function buildProfile({ favoriteGenres = [], favorites = [], ratings = [], watched = [], watchlist = [] }) {
  const seeds = new Map();
  const genreAffinity = new Map();
  const exclude = new Set();

  const addGenres = (ids, w) => {
    for (const g of asIds(ids)) genreAffinity.set(g, (genreAffinity.get(g) || 0) + w);
  };
  const addSeed = (item, weight, reason) => {
    const k = keyOf(item.mediaType, item.tmdbId);
    exclude.add(k);
    if (weight <= 0) return;
    const prev = seeds.get(k);
    if (prev) {
      prev.weight += weight;
      if (weight > prev.topWeight) {
        prev.reason = reason;
        prev.topWeight = weight;
      }
    } else {
      seeds.set(k, { mediaType: item.mediaType, tmdbId: item.tmdbId, title: item.title, weight, topWeight: weight, reason });
    }
  };

  for (const g of asIds(favoriteGenres)) genreAffinity.set(g, (genreAffinity.get(g) || 0) + 2);

  for (const f of favorites) {
    addSeed(f, 3, 'favorite');
    addGenres(f.genreIds, 1.5);
  }
  for (const r of ratings) {
    const w = r.rating - 5;
    if (w > 0) {
      addSeed(r, w, 'rated');
      addGenres(r.genreIds, w * 0.4);
    } else {
      exclude.add(keyOf(r.mediaType, r.tmdbId));
      if (r.rating <= 4) addGenres(r.genreIds, -0.75);
    }
  }
  for (const w of watched) {
    addSeed(w, 1.5, 'watched');
    addGenres(w.genreIds, 0.5);
  }
  for (const w of watchlist) {
    addSeed(w, 1, 'watchlist');
    addGenres(w.genreIds, 0.5);
  }

  const topSeeds = [...seeds.values()].sort((a, b) => b.weight - a.weight).slice(0, MAX_SEEDS);
  return { seeds: topSeeds, genreAffinity, exclude };
}

/**
 * Score candidate titles.
 * @param {Array<{seed, results}>} seedResults recommendations per seed
 */
export function scoreCandidates(seedResults, { genreAffinity, exclude }, { limit = 20 } = {}) {
  const maxAffinity = Math.max(1, ...[...genreAffinity.values()].map(Math.abs));
  const scored = new Map();

  for (const { seed, results } of seedResults) {
    results.forEach((item, rank) => {
      if (!item || item.mediaType === 'person') return;
      const k = keyOf(item.mediaType, item.id);
      if (exclude.has(k)) return;
      const decay = 1 / (1 + rank * 0.15);
      const contribution = seed.weight * decay;
      const entry = scored.get(k) || { item, score: 0, because: [] };
      entry.score += contribution;
      entry.because.push({ title: seed.title, contribution });
      scored.set(k, entry);
    });
  }

  for (const entry of scored.values()) {
    const g = entry.item.genreIds || [];
    const affinity = g.reduce((s, id) => s + (genreAffinity.get(id) || 0), 0) / maxAffinity;
    const quality = entry.item.rating ? (entry.item.rating - 6) * 0.3 : 0;
    const confidence = Math.min(1, (entry.item.voteCount || 0) / 200);
    entry.score += affinity * 1.2 + quality * confidence;
  }

  return [...scored.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item, score, because }) => {
      const top = because.sort((a, b) => b.contribution - a.contribution)[0];
      return { ...item, score: Math.round(score * 100) / 100, reason: top ? `Because you liked ${top.title}` : null };
    });
}

async function loadLibrary(userId) {
  const [prefs, favMovies, favTv, ratings, watched, watchlist] = await Promise.all([
    prisma.userPreference.findUnique({ where: { userId } }),
    prisma.favoriteMovie.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.favoriteTvShow.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.userRating.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' }, take: 100 }),
    prisma.watchedContent.findMany({ where: { userId }, orderBy: { watchedAt: 'desc' }, take: 100 }),
    prisma.watchlistItem.findMany({ where: { userId }, orderBy: { addedAt: 'desc' }, take: 100 }),
  ]);
  return {
    favoriteGenres: asIds(prefs?.favoriteGenres),
    favorites: [
      ...favMovies.map((f) => ({ ...f, mediaType: 'movie' })),
      ...favTv.map((f) => ({ ...f, mediaType: 'tv' })),
    ],
    ratings,
    watched,
    watchlist,
  };
}

export async function getPersonalizedRecommendations(userId, { limit = 20 } = {}) {
  return cache.wrap(`recs:${userId}:${limit}`, 60 * 5, async () => {
    const library = await loadLibrary(userId);
    const profile = buildProfile(library);

    if (profile.seeds.length) {
      const seedResults = await Promise.all(
        profile.seeds.map(async (seed) => {
          try {
            const recs = await tmdb.getRecommendations(seed.mediaType, seed.tmdbId);
            const results = recs.results.length
              ? recs.results
              : (await tmdb.getSimilar(seed.mediaType, seed.tmdbId)).results;
            return { seed, results };
          } catch {
            return { seed, results: [] };
          }
        }),
      );
      const items = scoreCandidates(seedResults, profile, { limit });
      if (items.length) return { strategy: 'personalized', items };
    }

    if (library.favoriteGenres.length) {
      const res = await tmdb.discover('movie', {
        genres: library.favoriteGenres.slice(0, 3).join('|'),
        sort: 'popularity.desc',
        minVotes: 100,
      });
      const items = res.results
        .filter((r) => !profile.exclude.has(keyOf(r.mediaType, r.id)))
        .slice(0, limit)
        .map((r) => ({ ...r, reason: 'Matches your favorite genres' }));
      if (items.length) return { strategy: 'genres', items };
    }

    const trending = await tmdb.getTrending({ mediaType: 'all', window: 'week' });
    return {
      strategy: 'trending',
      items: trending.results.filter((r) => r.mediaType !== 'person').slice(0, limit).map((r) => ({ ...r, reason: 'Trending this week' })),
    };
  });
}

export function invalidateRecommendations(userId) {
  for (const limit of [10, 12, 20, 24]) cache.delete(`recs:${userId}:${limit}`);
}

export { TTL };
