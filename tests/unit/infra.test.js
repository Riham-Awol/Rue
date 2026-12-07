import { describe, it, expect, vi } from 'vitest';
import { TTLCache } from '@/lib/cache';
import { rateLimit } from '@/lib/rate-limit';
import { parse, addWatchlistItemSchema, discoverSchema, registerSchema, profileUpdateSchema } from '@/lib/validation';

describe('TTLCache', () => {
  it('dedupes concurrent computations and expires entries', async () => {
    const c = new TTLCache(10);
    const fn = vi.fn(async () => 42);
    const [a, b] = await Promise.all([c.wrap('k', 1, fn), c.wrap('k', 1, fn)]);
    expect(a).toBe(42);
    expect(b).toBe(42);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.useFakeTimers();
    vi.advanceTimersByTime(1500);
    expect(c.get('k')).toBeUndefined();
    vi.useRealTimers();
  });
  it('evicts least recently used entries', () => {
    const c = new TTLCache(2);
    c.set('a', 1, 60);
    c.set('b', 2, 60);
    c.get('a');
    c.set('c', 3, 60);
    expect(c.get('b')).toBeUndefined();
    expect(c.get('a')).toBe(1);
  });
  it('does not cache failures', async () => {
    const c = new TTLCache();
    await expect(c.wrap('x', 60, async () => { throw new Error('boom'); })).rejects.toThrow('boom');
    expect(await c.wrap('x', 60, async () => 'ok')).toBe('ok');
  });
});

describe('rateLimit', () => {
  it('blocks after the limit', () => {
    const key = `t-${Math.random()}`;
    for (let i = 0; i < 3; i += 1) expect(rateLimit(key, { limit: 3, windowMs: 1000 }).allowed).toBe(true);
    const r = rateLimit(key, { limit: 3, windowMs: 1000 });
    expect(r.allowed).toBe(false);
    expect(r.retryAfter).toBeGreaterThan(0);
  });
});

describe('validation', () => {
  it('rejects unsafe poster paths and unknown media types', () => {
    expect(() => parse(addWatchlistItemSchema, { mediaType: 'movie', tmdbId: 1, title: 'x', posterPath: '../../etc' })).toThrow();
    expect(() => parse(addWatchlistItemSchema, { mediaType: 'book', tmdbId: 1, title: 'x' })).toThrow();
    expect(parse(addWatchlistItemSchema, { mediaType: 'tv', tmdbId: '5', title: 'x' }).tmdbId).toBe(5);
  });
  it('field errors are exposed on VALIDATION_ERROR', () => {
    try {
      parse(registerSchema, { displayName: 'A', email: 'bad', password: 'short' });
    } catch (e) {
      expect(e.code).toBe('VALIDATION_ERROR');
      expect(Object.keys(e.details.fields).sort()).toEqual(['displayName', 'email', 'password']);
    }
  });
  it('discover filters coerce and bound values', () => {
    const f = parse(discoverSchema, { page: '2', year: '2020', minRating: '7.5', genres: '28,12' });
    expect(f).toMatchObject({ page: 2, year: 2020, minRating: 7.5, genres: '28,12', mediaType: 'movie' });
    expect(() => parse(discoverSchema, { genres: '28;DROP' })).toThrow();
  });
  it('only accepts image data URLs for avatars and uppercases regions', () => {
    expect(() => parse(profileUpdateSchema, { avatarUrl: 'https://evil.example/x.png' })).toThrow();
    expect(parse(profileUpdateSchema, { preferredRegion: 'et' }).preferredRegion).toBe('ET');
  });
});
