import { describe, it, expect } from 'vitest';
import { normalizeMedia, normalizeList, normalizeVideos, normalizeCredits, normalizeTvDetails } from '@/lib/services/normalize';
import { normalizeOmdb } from '@/lib/services/omdb.service';
import { normalizeYoutubeSearch } from '@/lib/services/youtube.service';
import { normalizeWatchmodeSources } from '@/lib/services/watchmode.service';

describe('normalizeMedia', () => {
  it('maps a TMDB movie', () => {
    const m = normalizeMedia({ id: 1, title: 'A', release_date: '2020-05-01', vote_average: 7.456, genre_ids: [1], poster_path: '/p.jpg' }, 'movie');
    expect(m).toMatchObject({ id: 1, mediaType: 'movie', title: 'A', year: 2020, rating: 7.5, posterPath: '/p.jpg', genreIds: [1] });
  });
  it('maps a TMDB tv show and infers type from media_type', () => {
    const t = normalizeMedia({ id: 2, name: 'S', first_air_date: '2011-01-01', media_type: 'tv' });
    expect(t).toMatchObject({ mediaType: 'tv', title: 'S', year: 2011 });
  });
  it('handles missing values without throwing', () => {
    const m = normalizeMedia({ id: 3 }, 'movie');
    expect(m).toMatchObject({ title: 'Untitled', year: null, rating: null, posterPath: null });
  });
  it('drops adult titles from lists and caps total pages at 500', () => {
    const l = normalizeList({ page: 1, total_pages: 9999, results: [{ id: 1, title: 'ok' }, { id: 2, title: 'x', adult: true }] }, 'movie');
    expect(l.results).toHaveLength(1);
    expect(l.totalPages).toBe(500);
  });
});

describe('normalizeVideos', () => {
  it('keeps YouTube trailers/teasers, official trailers first', () => {
    const v = normalizeVideos({
      results: [
        { key: 'a', site: 'YouTube', type: 'Teaser', official: true },
        { key: 'b', site: 'Vimeo', type: 'Trailer', official: true },
        { key: 'c', site: 'YouTube', type: 'Trailer', official: false },
        { key: 'd', site: 'YouTube', type: 'Trailer', official: true },
        { key: 'e', site: 'YouTube', type: 'Featurette', official: true },
      ],
    });
    expect(v.map((x) => x.key)).toEqual(['d', 'a', 'c']);
  });
});

describe('normalizeCredits', () => {
  it('orders cast and extracts unique directors', () => {
    const c = normalizeCredits({
      cast: [{ id: 2, name: 'B', order: 1 }, { id: 1, name: 'A', order: 0 }],
      crew: [{ id: 9, name: 'D', job: 'Director' }, { id: 9, name: 'D', job: 'Director' }, { id: 8, name: 'W', job: 'Screenplay' }],
    });
    expect(c.cast.map((p) => p.name)).toEqual(['A', 'B']);
    expect(c.directors).toHaveLength(1);
    expect(c.writers[0].name).toBe('W');
  });
});

describe('normalizeTvDetails', () => {
  it('hides specials season when real seasons exist', () => {
    const t = normalizeTvDetails({ id: 1, name: 'S', seasons: [{ id: 1, season_number: 0 }, { id: 2, season_number: 1 }] });
    expect(t.seasons.map((s) => s.seasonNumber)).toEqual([1]);
  });
});

describe('provider normalizers', () => {
  it('OMDb: converts N/A to null and parses ratings', () => {
    const o = normalizeOmdb({ Response: 'True', imdbID: 'tt1', imdbRating: '8.1', Awards: 'N/A', Ratings: [{ Source: 'Rotten Tomatoes', Value: '90%' }] });
    expect(o).toMatchObject({ imdbRating: 8.1, awards: null, rottenTomatoes: '90%' });
    expect(normalizeOmdb({ Response: 'False' })).toBeNull();
  });
  it('YouTube: keeps relevant trailer results only, decodes entities', () => {
    const r = normalizeYoutubeSearch(
      {
        items: [
          { id: { videoId: 'x' }, snippet: { title: 'Dune &amp; Co Official Trailer', channelTitle: 'WB' } },
          { id: { videoId: 'y' }, snippet: { title: 'Dune reaction video', channelTitle: 'Fan' } },
          { id: { videoId: 'z' }, snippet: { title: 'Other Movie Trailer', channelTitle: 'Fan' } },
        ],
      },
      'Dune',
    );
    expect(r.map((v) => v.key)).toEqual(['x']);
    expect(r[0].name).toBe('Dune & Co Official Trailer');
  });
  it('Watchmode: maps types and keeps best format per provider/category', () => {
    const r = normalizeWatchmodeSources([
      { source_id: 1, name: 'P', type: 'buy', format: 'SD', price: 9.99, region: 'US', web_url: 'u1' },
      { source_id: 1, name: 'P', type: 'buy', format: '4K', price: 19.99, region: 'US', web_url: 'u2' },
      { source_id: 2, name: 'Q', type: 'sub', region: 'US', web_url: 'u3' },
    ]);
    expect(r).toHaveLength(2);
    expect(r.find((p) => p.name === 'P')).toMatchObject({ category: 'buy', format: '4K', url: 'u2' });
    expect(r.find((p) => p.name === 'Q').category).toBe('subscription');
  });
});
