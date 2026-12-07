import { describe, it, expect } from 'vitest';
import { buildProfile, scoreCandidates } from '@/lib/services/recommendation.service';

const item = (id, genreIds = [], extra = {}) => ({ id, mediaType: 'movie', title: `M${id}`, genreIds, rating: 7, voteCount: 500, ...extra });

describe('buildProfile', () => {
  it('weights favorites and high ratings above watchlist entries', () => {
    const p = buildProfile({
      favoriteGenres: [28],
      favorites: [{ mediaType: 'movie', tmdbId: 1, title: 'Fav', genreIds: [28] }],
      ratings: [
        { mediaType: 'movie', tmdbId: 2, title: 'Loved', genreIds: [18], rating: 10 },
        { mediaType: 'movie', tmdbId: 3, title: 'Hated', genreIds: [27], rating: 2 },
      ],
      watched: [],
      watchlist: [{ mediaType: 'movie', tmdbId: 4, title: 'Later', genreIds: [] }],
    });
    expect(p.seeds.map((s) => s.title)).toEqual(['Loved', 'Fav', 'Later']);
    expect(p.exclude.has('movie:3')).toBe(true);
    expect(p.genreAffinity.get(27)).toBeLessThan(0);
    expect(p.genreAffinity.get(28)).toBeGreaterThan(p.genreAffinity.get(18));
  });
});

describe('scoreCandidates', () => {
  const profile = buildProfile({
    favoriteGenres: [878],
    favorites: [{ mediaType: 'movie', tmdbId: 1, title: 'Fav', genreIds: [878] }],
    ratings: [],
    watched: [{ mediaType: 'movie', tmdbId: 50, title: 'Seen', genreIds: [] }],
    watchlist: [],
  });

  it('excludes titles already in the library', () => {
    const out = scoreCandidates([{ seed: profile.seeds[0], results: [item(50), item(1), item(60)] }], profile);
    expect(out.map((r) => r.id)).toEqual([60]);
  });

  it('boosts titles recommended by several seeds and matching favorite genres', () => {
    const seedA = { title: 'A', weight: 3 };
    const seedB = { title: 'B', weight: 1 };
    const out = scoreCandidates(
      [
        { seed: seedA, results: [item(10, [35]), item(11, [878])] },
        { seed: seedB, results: [item(11, [878]), item(12, [35])] },
      ],
      profile,
    );
    expect(out[0].id).toBe(11);
    expect(out[0].reason).toBe('Because you liked A');
  });

  it('respects the limit', () => {
    const results = Array.from({ length: 30 }, (_, i) => item(100 + i));
    expect(scoreCandidates([{ seed: { title: 'A', weight: 1 }, results }], profile, { limit: 5 })).toHaveLength(5);
  });
});
