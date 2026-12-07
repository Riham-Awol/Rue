import { describe, it, expect } from 'vitest';
import { normalizeTmdbProviders, mergeProviders } from '@/lib/services/streaming-availability.service';

describe('streaming availability', () => {
  it('maps TMDB categories for the requested region only', () => {
    const r = normalizeTmdbProviders({ link: 'L', flatrate: [{ provider_id: 1, provider_name: 'Netflix' }], ads: [{ provider_id: 2, provider_name: 'Tubi' }] }, 'ET');
    expect(r).toEqual([
      expect.objectContaining({ name: 'Netflix', category: 'subscription', region: 'ET', url: 'L' }),
      expect.objectContaining({ name: 'Tubi', category: 'free', withAds: true }),
    ]);
    expect(normalizeTmdbProviders(undefined, 'ET')).toEqual([]);
  });
  it('merges sources, preferring Watchmode deep links and sorting by category', () => {
    const merged = mergeProviders(
      [{ name: 'Disney Plus', category: 'subscription', url: 'deep', source: 'watchmode' }],
      [
        { name: 'Disney+', category: 'subscription', url: 'tmdb', source: 'tmdb' },
        { name: 'Apple TV', category: 'buy', url: 'tmdb', source: 'tmdb' },
        { name: 'Apple TV', category: 'rent', url: 'tmdb', source: 'tmdb' },
      ],
    );
    expect(merged.map((p) => `${p.name}:${p.category}`)).toEqual(['Disney Plus:subscription', 'Apple TV:rent', 'Apple TV:buy']);
    expect(merged[0].url).toBe('deep');
  });
});
