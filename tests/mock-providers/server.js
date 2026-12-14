/* eslint-disable no-console */
// Offline stand-in for TMDB, OMDb, YouTube and Watchmode used by the e2e
// smoke tests. All titles are synthetic ("Sample Film 12") — it exists only
// so the full app can be exercised without network access or API keys.
//
//   node tests/mock-providers/server.js            (port 4010)
//   TMDB_BASE_URL=http://localhost:4010/3 ... npm run dev
const http = require('node:http');

const PORT = Number(process.env.MOCK_PORT || 4010);
const MOVIE_GENRES = [
  [28, 'Action'], [12, 'Adventure'], [16, 'Animation'], [35, 'Comedy'], [80, 'Crime'], [99, 'Documentary'],
  [18, 'Drama'], [10751, 'Family'], [14, 'Fantasy'], [27, 'Horror'], [9648, 'Mystery'], [10749, 'Romance'],
  [878, 'Science Fiction'], [53, 'Thriller'],
].map(([id, name]) => ({ id, name }));
const TV_GENRES = [[10759, 'Action & Adventure'], [35, 'Comedy'], [80, 'Crime'], [18, 'Drama'], [10765, 'Sci-Fi & Fantasy'], [9648, 'Mystery']].map(
  ([id, name]) => ({ id, name }),
);
const WORDS = ['Crimson', 'Silent', 'Golden', 'Last', 'Midnight', 'Iron', 'Hidden', 'Velvet', 'Broken', 'Neon', 'Distant', 'Wild'];
const NOUNS = ['Horizon', 'Empire', 'Signal', 'Harbor', 'Orbit', 'Kingdom', 'Echo', 'Frontier', 'Vault', 'Tide', 'Cipher', 'Garden'];

const titleFor = (id, tv) =>
  id === 1 && !tv
    ? 'The Extraordinarily Long Chronicles of the Midnight Archive: Doomsday 1' // exercises long-title layout
    : `${WORDS[id % WORDS.length]} ${NOUNS[(id * 7) % NOUNS.length]}${tv ? ' (Series)' : ''} ${id}`;
const pick = (arr, id, n) => Array.from({ length: n }, (_, i) => arr[(id + i * 3) % arr.length].id);
const date = (id, offsetDays = 0) => new Date(Date.UTC(1995 + (id % 30), id % 12, 1 + (id % 27)) + offsetDays * 864e5).toISOString().slice(0, 10);

function movie(id) {
  return {
    id,
    title: titleFor(id),
    original_title: titleFor(id),
    overview: `A synthetic test film #${id}. A lone archivist discovers a vault of forgotten reels that rewrite the history of cinema.`,
    poster_path: `/poster-${id}.svg`,
    backdrop_path: `/backdrop-${id}.svg`,
    release_date: date(id),
    vote_average: 5 + (id % 50) / 10,
    vote_count: 100 + id * 13,
    popularity: 1000 - id,
    genre_ids: pick(MOVIE_GENRES, id, 3),
    original_language: id % 5 === 0 ? 'fr' : 'en',
    adult: false,
    media_type: 'movie',
  };
}
function tv(id) {
  return {
    id,
    name: titleFor(id, true),
    original_name: titleFor(id, true),
    overview: `A synthetic test series #${id} about a family of projectionists keeping an old cinema alive.`,
    poster_path: `/poster-tv-${id}.svg`,
    backdrop_path: `/backdrop-tv-${id}.svg`,
    first_air_date: date(id),
    vote_average: 6 + (id % 40) / 10,
    vote_count: 50 + id * 7,
    popularity: 900 - id,
    genre_ids: pick(TV_GENRES, id, 2),
    original_language: 'en',
    media_type: 'tv',
  };
}
function person(id) {
  return {
    id,
    name: `Test Person ${id}`,
    profile_path: `/profile-${id}.svg`,
    known_for_department: id % 4 === 0 ? 'Directing' : 'Acting',
    popularity: 50 - (id % 50),
    known_for: [movie(id + 1), movie(id + 2)],
    media_type: 'person',
  };
}
const page = (items, p = 1, totalPages = 5) => ({ page: Number(p), results: items, total_pages: totalPages, total_results: totalPages * items.length });
const range = (start, n) => Array.from({ length: n }, (_, i) => start + i);
const videos = (id) => ({
  results:
    id % 7 === 0
      ? [] // no TMDB trailer → triggers YouTube fallback
      : [
          { key: `dQw4w9WgXcQ`, name: `Official Trailer`, site: 'YouTube', type: 'Trailer', official: true, published_at: '2024-01-01T00:00:00Z' },
          { key: `M7lc1UVf-VE`, name: `Teaser`, site: 'YouTube', type: 'Teaser', official: true, published_at: '2023-06-01T00:00:00Z' },
        ],
});
const credits = (id) => ({
  cast: range(id * 10, 8).map((pid, i) => ({ id: pid, name: `Test Person ${pid}`, character: `Character ${i + 1}`, profile_path: `/profile-${pid}.svg`, order: i })),
  crew: [
    { id: id * 10 + 100, name: `Test Person ${id * 10 + 100}`, job: 'Director', profile_path: null },
    { id: id * 10 + 101, name: `Test Person ${id * 10 + 101}`, job: 'Screenplay', profile_path: null },
  ],
});
function watchProviders(id) {
  const us = { link: `https://www.themoviedb.org/movie/${id}/watch?locale=US`, flatrate: [{ provider_id: 8, provider_name: 'StreamFlix', logo_path: '/logo-8.svg' }], rent: [{ provider_id: 2, provider_name: 'RentBox', logo_path: '/logo-2.svg' }] };
  const results = { US: us, GB: us };
  if (id % 3 === 0) results.ET = { link: `https://www.themoviedb.org/movie/${id}/watch?locale=ET`, flatrate: [{ provider_id: 9, provider_name: 'AfriStream', logo_path: '/logo-9.svg' }] };
  return { id, results };
}

function svg(label, w, h, hue) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,35%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},60%,10%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" fill="rgba(255,255,255,.55)" font-family="sans-serif" font-size="${Math.round(w / 12)}" text-anchor="middle">${label}</text></svg>`;
}

function tmdb(path, q) {
  let m;
  const p = q.get('page') || 1;
  if ((m = path.match(/^\/trending\/(all|movie|tv)\/(day|week)$/))) {
    const base = (Number(p) - 1) * 20 + 1;
    const items = range(base, 20).map((id) => (m[1] === 'tv' || (m[1] === 'all' && id % 4 === 0) ? tv(id) : movie(id)));
    return page(items, p);
  }
  if ((m = path.match(/^\/movie\/(popular|top_rated|now_playing|upcoming)$/))) return page(range(100 + (Number(p) - 1) * 20, 20).map(movie), p);
  if ((m = path.match(/^\/tv\/(popular|top_rated|on_the_air|airing_today)$/))) return page(range(300 + (Number(p) - 1) * 20, 20).map(tv), p);
  if ((m = path.match(/^\/discover\/(movie|tv)$/))) {
    const make = m[1] === 'tv' ? tv : movie;
    const genre = Number((q.get('with_genres') || '').split(/[,|]/)[0]) || 0;
    if (q.get('vote_average.gte') === '10') return page([], 1, 0);
    const items = range(500 + genre + (Number(p) - 1) * 20, 20).map(make);
    if (genre) items.forEach((i) => (i.genre_ids = [genre, ...i.genre_ids.filter((g) => g !== genre)].slice(0, 3)));
    return page(items, p, 3);
  }
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/watch\/providers$/))) return watchProviders(Number(m[2]));
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/(recommendations|similar)$/))) {
    const id = Number(m[2]);
    const make = m[1] === 'tv' ? tv : movie;
    return page(range(id + (m[3] === 'similar' ? 50 : 20), 12).map(make), p, 2);
  }
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/videos$/))) return videos(Number(m[2]));
  if ((m = path.match(/^\/movie\/(\d+)\/credits$/))) return credits(Number(m[1]));
  if ((m = path.match(/^\/tv\/(\d+)\/season\/(\d+)$/))) {
    const id = Number(m[1]);
    const s = Number(m[2]);
    if (s > 3) return null;
    return {
      id: id * 100 + s,
      season_number: s,
      name: `Season ${s}`,
      overview: `Season ${s} of the test series.`,
      poster_path: `/season-${id}-${s}.svg`,
      air_date: date(id + s),
      episodes: range(1, 8).map((e) => ({ id: id * 1000 + s * 10 + e, episode_number: e, name: `Episode ${e}`, overview: `Episode ${e} synopsis.`, air_date: date(id + s, e * 7), runtime: 45, still_path: `/still-${id}-${s}-${e}.svg`, vote_average: 7.5, vote_count: 20 })),
    };
  }
  if ((m = path.match(/^\/movie\/(\d+)$/))) {
    const id = Number(m[1]);
    if (id === 999999) return null;
    const base = movie(id);
    return {
      ...base,
      genres: base.genre_ids.map((g) => MOVIE_GENRES.find((x) => x.id === g)),
      tagline: 'Every frame hides a secret.',
      runtime: 90 + (id % 60),
      status: 'Released',
      imdb_id: `tt${String(1000000 + id)}`,
      budget: 50_000_000,
      revenue: 210_000_000,
      homepage: '',
      spoken_languages: [{ english_name: 'English' }],
      production_companies: [{ id: 1, name: 'Synthetic Pictures', logo_path: null, origin_country: 'US' }],
      production_countries: [{ name: 'United States of America' }],
      credits: credits(id),
      videos: videos(id),
      release_dates: { results: [{ iso_3166_1: 'US', release_dates: [{ certification: 'PG-13' }] }] },
      external_ids: { imdb_id: `tt${String(1000000 + id)}` },
      recommendations: page(range(id + 20, 12).map(movie)),
      similar: page(range(id + 50, 12).map(movie)),
    };
  }
  if ((m = path.match(/^\/tv\/(\d+)$/))) {
    const id = Number(m[1]);
    const base = tv(id);
    return {
      ...base,
      genres: base.genre_ids.map((g) => TV_GENRES.find((x) => x.id === g)),
      status: 'Returning Series',
      type: 'Scripted',
      number_of_seasons: 3,
      number_of_episodes: 24,
      episode_run_time: [45],
      last_air_date: date(id, 400),
      created_by: [{ id: 77, name: 'Test Person 77', profile_path: null }],
      networks: [{ id: 1, name: 'Test Network', logo_path: null }],
      production_companies: [],
      spoken_languages: [{ english_name: 'English' }],
      seasons: [0, 1, 2, 3].map((s) => ({ id: id * 100 + s, season_number: s, name: s ? `Season ${s}` : 'Specials', overview: '', poster_path: null, air_date: date(id + s), episode_count: 8, vote_average: 7.8 })),
      next_episode_to_air: { name: 'The Return', air_date: '2027-01-15', season_number: 3, episode_number: 5 },
      credits: credits(id),
      videos: videos(id),
      external_ids: { imdb_id: `tt${2000000 + id}` },
      content_ratings: { results: [{ iso_3166_1: 'US', rating: 'TV-14' }] },
      recommendations: page(range(id + 20, 12).map(tv)),
      similar: page(range(id + 50, 12).map(tv)),
    };
  }
  if ((m = path.match(/^\/person\/(\d+)$/))) {
    const id = Number(m[1]);
    return { ...person(id), biography: `Test Person ${id} is a synthetic biography for testing.`, birthday: '1980-04-02', place_of_birth: 'Addis Ababa, Ethiopia', imdb_id: `nm${100000 + id}`, combined_credits: { cast: range(id, 10).map((x) => ({ ...movie(x), character: 'Lead' })), crew: [] } };
  }
  if ((m = path.match(/^\/search\/(multi|movie|tv|person)$/))) {
    const query = (q.get('query') || '').toLowerCase();
    if (query.includes('zzzz')) return page([], 1, 0);
    const kind = m[1];
    const base = (Number(p) - 1) * 10 + 1;
    let items;
    if (kind === 'movie') items = range(base, 10).map(movie);
    else if (kind === 'tv') items = range(base, 10).map(tv);
    else if (kind === 'person') items = range(base, 10).map(person);
    else items = range(base, 10).map((id) => (id % 3 === 0 ? tv(id) : id % 5 === 0 ? person(id) : movie(id)));
    return page(items, p, 3);
  }
  if ((m = path.match(/^\/genre\/(movie|tv)\/list$/))) return { genres: m[1] === 'tv' ? TV_GENRES : MOVIE_GENRES };
  if (path === '/configuration/languages') return [{ iso_639_1: 'en', english_name: 'English' }, { iso_639_1: 'fr', english_name: 'French' }, { iso_639_1: 'am', english_name: 'Amharic' }];
  return undefined;
}

function watchmode(path, q) {
  let m;
  if (path === '/search/') {
    const id = Number(q.get('search_value'));
    return { title_results: id % 2 === 0 ? [{ id: 9_000_000 + id }] : [] };
  }
  if ((m = path.match(/^\/title\/(\d+)\/sources\/$/))) {
    const tmdbId = Number(m[1]) - 9_000_000;
    const regions = (q.get('regions') || 'US').split(',');
    const all = [
      { source_id: 203, name: 'StreamFlix', type: 'sub', region: 'US', web_url: 'https://example.com/streamflix', format: 'HD', price: null },
      { source_id: 24, name: 'ShopTV', type: 'buy', region: 'US', web_url: 'https://example.com/shoptv', format: '4K', price: 14.99 },
    ];
    if (tmdbId % 6 === 0) all.push({ source_id: 500, name: 'AfriStream', type: 'sub', region: 'ET', web_url: 'https://example.com/afristream', format: 'HD', price: null });
    return all.filter((s) => regions.includes(s.region));
  }
  if (path === '/sources/') return [{ id: 203, name: 'StreamFlix', logo_100px: null }, { id: 24, name: 'ShopTV', logo_100px: null }, { id: 500, name: 'AfriStream', logo_100px: null }];
  return undefined;
}

// ---------- Internet Archive (feature_films) ----------
const ARCHIVE_SUBJECTS = ['comedy', 'horror', 'drama', 'film noir', 'western', 'science fiction'];
function archiveDoc(n) {
  const id = `free_film_${n}`;
  return {
    identifier: id,
    title: `Public Reel ${n}`,
    year: String(1920 + (n % 50)),
    runtime: n % 3 === 0 ? `1:${String(10 + (n % 40)).padStart(2, '0')}:05` : `${60 + (n % 50)} min`,
    description: `<p>A synthetic <b>public-domain</b> film #${n}.<br>Restored &amp; free.</p>`,
    subject: [ARCHIVE_SUBJECTS[n % ARCHIVE_SUBJECTS.length], 'feature film'],
    licenseurl: n % 4 === 0 ? 'http://creativecommons.org/publicdomain/mark/1.0/' : 'http://creativecommons.org/licenses/publicdomain/',
    downloads: 100000 - n * 100,
    creator: `Studio ${n % 7}`,
    collection: ['feature_films', 'moviesandfilms'],
    mediatype: 'movies',
  };
}
// A free copy of the synthetic TMDB movie 12, used to test the "watch free" banner.
// (modern indie film released by its makers under CC BY — not a big TMDB title)
const MATCHED = { ...archiveDoc(999), identifier: 'crimson_horizon_12', title: 'Crimson Horizon 12', year: date(12).slice(0, 4), licenseurl: 'http://creativecommons.org/licenses/by/4.0/' };
// Mislabelled uploads that the app must reject: a recent film marked CC0, and a
// widely released film (TMDB "Iron Garden 5", 165 votes) marked CC BY.
const FAKE_PD = { ...archiveDoc(997), identifier: 'fake_pd_2014', title: 'Haider ( 2014)', year: '2014', licenseurl: 'http://creativecommons.org/publicdomain/zero/1.0/' };
const COMMERCIAL = { ...archiveDoc(996), identifier: 'commercial_cc', title: 'Iron Garden 5', year: date(5).slice(0, 4), licenseurl: 'http://creativecommons.org/licenses/by/3.0/' };
// Items that must be filtered out by the app.
const UNLICENSED = { ...archiveDoc(998), identifier: 'no_licence', title: 'Unlicensed Upload', licenseurl: undefined };
const DUPLICATE = { ...archiveDoc(1), identifier: 'free_film_1_copy' };
const ARCHIVE_DOCS = [...Array.from({ length: 60 }, (_, i) => archiveDoc(i + 1)), MATCHED, UNLICENSED, DUPLICATE, FAKE_PD, COMMERCIAL];

function archiveSearch(q) {
  const query = q.get('q') || '';
  let docs = ARCHIVE_DOCS;
  const title = query.match(/(?<!-)title:\(([^)]*)\)/);
  if (title) {
    const words = title[1].toLowerCase().split(/\s+/).filter(Boolean);
    docs = docs.filter((d) => words.every((w) => `${d.title} ${d.subject.join(' ')}`.toLowerCase().includes(w)));
  }
  const yr = query.match(/year:\[(\d+) TO (\d+)\]/);
  if (yr) docs = docs.filter((d) => Number(d.year) >= Number(yr[1]) && Number(d.year) <= Number(yr[2]));
  const subj = query.match(/AND subject:\(([^)]*)\)/);
  if (subj) {
    const terms = subj[1].toLowerCase().split(/\s+or\s+/).map((t) => t.replace(/"/g, '').trim());
    docs = docs.filter((d) => d.subject.some((s) => terms.some((t) => s.includes(t))));
  }
  const rows = Number(q.get('rows') || 50);
  const p = Number(q.get('page') || 1);
  return { response: { numFound: docs.length, start: (p - 1) * rows, docs: docs.slice((p - 1) * rows, p * rows) } };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const q = url.searchParams;
  const send = (status, body, type = 'application/json') => {
    res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
    res.end(type === 'application/json' ? JSON.stringify(body) : body);
  };

  let m;
  if ((m = url.pathname.match(/^\/t\/p\/([a-z0-9]+)\/(.+)\.svg$/))) {
    const name = m[2];
    const n = Number((name.match(/\d+/) || [0])[0]);
    const wide = /backdrop|still/.test(name);
    const square = /logo|profile/.test(name);
    return send(200, svg(name.replace(/-\d.*/, ''), wide ? 1280 : square ? 300 : 500, wide ? 720 : square ? 300 : 750, (n * 37) % 360), 'image/svg+xml');
  }
  if (url.pathname.startsWith('/3/')) {
    const auth = req.headers.authorization || q.get('api_key');
    if (!auth) return send(401, { status_message: 'Invalid API key' });
    const body = tmdb(url.pathname.slice(2), q);
    return body == null ? send(404, { status_message: 'Not found' }) : send(200, body);
  }
  if (url.pathname.startsWith('/omdb')) {
    const id = q.get('i');
    return send(200, id ? { Response: 'True', imdbID: id, imdbRating: '7.9', imdbVotes: '123,456', Awards: 'Won 2 Oscars. 14 wins & 30 nominations.', Ratings: [{ Source: 'Rotten Tomatoes', Value: '91%' }, { Source: 'Metacritic', Value: '78/100' }], Director: 'Test Person', Runtime: '120 min', BoxOffice: '$100,000,000' } : { Response: 'False' });
  }
  if (url.pathname === '/youtube/v3/search') {
    return send(200, { items: [{ id: { videoId: 'ScMzIvxBSi4' }, snippet: { title: `${(q.get('q') || '').split(' official')[0]} Official Trailer`, channelTitle: 'Synthetic Studios', publishedAt: '2024-02-02T00:00:00Z' } }] });
  }
  if (url.pathname.startsWith('/watchmode/v1')) {
    const body = watchmode(url.pathname.replace('/watchmode/v1', ''), q);
    return body === undefined ? send(404, { error: 'not found' }) : send(200, body);
  }
  if (url.pathname === '/archive/advancedsearch.php') return send(200, archiveSearch(q));
  if ((m = url.pathname.match(/^\/archive\/metadata\/(.+)$/))) {
    const doc = ARCHIVE_DOCS.find((d) => d.identifier === decodeURIComponent(m[1]));
    return send(200, doc ? { metadata: doc, files: [] } : {});
  }
  if ((m = url.pathname.match(/^\/archive\/services\/img\/(.+)$/))) {
    const n = Number((m[1].match(/\d+/) || [0])[0]);
    return send(200, svg(m[1], n % 2 ? 640 : 300, n % 2 ? 480 : 450, (n * 53) % 360), 'image/svg+xml');
  }
  if ((m = url.pathname.match(/^\/archive\/embed\/(.+)$/))) {
    return send(200, `<!doctype html><body style="margin:0;background:#111;color:#ccc;font:16px sans-serif;display:flex;align-items:center;justify-content:center;height:100vh">Archive player: ${m[1].replace(/[^\w.-]/g, '')}</body>`, 'text/html');
  }
  return send(404, { error: 'unknown mock route', path: url.pathname });
});

server.listen(PORT, () => console.log(`[mock-providers] listening on http://localhost:${PORT}`));
