// End-to-end API smoke test. Run against a running server (mock providers):
//   BASE_URL=http://localhost:3000 node tests/e2e/api-smoke.mjs
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
let passed = 0;
const failures = [];

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  ✗ ${name}\n      ${e.message}`);
  }
}

class Client {
  constructor() {
    this.cookies = new Map();
  }
  cookieHeader() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  }
  async req(path, { method = 'GET', body, form, ip } = {}) {
    const headers = { cookie: this.cookieHeader(), 'x-forwarded-for': ip || '10.0.0.1' };
    let payload;
    if (body) {
      headers['content-type'] = 'application/json';
      payload = JSON.stringify(body);
    } else if (form) {
      headers['content-type'] = 'application/x-www-form-urlencoded';
      payload = new URLSearchParams(form).toString();
    }
    const res = await fetch(BASE + path, { method, headers, body: payload, redirect: 'manual' });
    for (const c of res.headers.getSetCookie?.() || []) {
      const [pair] = c.split(';');
      const i = pair.indexOf('=');
      this.cookies.set(pair.slice(0, i), pair.slice(i + 1));
    }
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* not json */
    }
    return { status: res.status, json, text, headers: res.headers };
  }
  async login(email, password) {
    const { json } = await this.req('/api/auth/csrf');
    const r = await this.req('/api/auth/callback/credentials', { method: 'POST', form: { csrfToken: json.csrfToken, email, password, callbackUrl: BASE } });
    const session = await this.req('/api/auth/session');
    return { status: r.status, user: session.json?.user };
  }
}

const anon = new Client();
const ok = (r) => {
  assert.equal(r.status, 200, `expected 200, got ${r.status}: ${r.text.slice(0, 200)}`);
  assert.equal(r.json.success, true);
  return r.json;
};

console.log('\nCatalog endpoints');
for (const path of [
  '/api/movies/trending',
  '/api/movies/popular',
  '/api/movies/top-rated',
  '/api/movies/upcoming',
  '/api/movies/now-playing',
  '/api/tv/popular',
  '/api/tv/top-rated',
  '/api/trending?mediaType=tv&window=day',
]) {
  await test(`GET ${path}`, async () => {
    const j = ok(await anon.req(path));
    assert.ok(Array.isArray(j.data) && j.data.length > 0, 'non-empty list');
    assert.ok(j.meta.page === 1 && j.meta.totalPages >= 1, 'pagination meta');
    assert.ok(j.data.every((i) => i.id && i.title && i.mediaType), 'normalized shape');
  });
}

await test('GET /api/movies/popular?page=2 paginates', async () => {
  const j = ok(await anon.req('/api/movies/popular?page=2'));
  assert.equal(j.meta.page, 2);
});
await test('GET /api/movies/popular?page=0 → 400 validation', async () => {
  const r = await anon.req('/api/movies/popular?page=0');
  assert.equal(r.status, 400);
  assert.equal(r.json.error.code, 'VALIDATION_ERROR');
});
await test('GET /api/movies/discover with filters', async () => {
  const j = ok(await anon.req('/api/movies/discover?genres=28&year=2010&minRating=6&language=en&sort=vote_average.desc'));
  assert.ok(j.data.length > 0);
  assert.equal(j.data[0].genreIds[0], 28);
});
await test('GET /api/movies/discover rejects unknown sort', async () => {
  assert.equal((await anon.req('/api/movies/discover?sort=hack')).status, 400);
});
await test('GET /api/tv/discover', async () => ok(await anon.req('/api/tv/discover?sort=name.asc')));

console.log('\nDetails');
await test('GET /api/movies/12 (TMDB + OMDb enrichment)', async () => {
  const { data } = ok(await anon.req('/api/movies/12'));
  assert.equal(data.id, 12);
  assert.ok(data.runtime && data.genres.length && data.cast.length && data.directors.length);
  assert.equal(data.omdb.imdbRating, 7.9);
  assert.ok(data.omdb.awards);
});
await test('GET /api/movies/999999 → 404', async () => {
  const r = await anon.req('/api/movies/999999');
  assert.equal(r.status, 404);
  assert.equal(r.json.error.code, 'NOT_FOUND');
});
await test('GET /api/movies/abc → 400', async () => assert.equal((await anon.req('/api/movies/abc')).status, 400));
await test('GET /api/movies/12/cast', async () => assert.ok(ok(await anon.req('/api/movies/12/cast')).data.cast.length > 0));
await test('GET /api/movies/12/recommendations', async () => assert.ok(ok(await anon.req('/api/movies/12/recommendations')).data.length > 0));
await test('GET /api/movies/12/similar', async () => assert.ok(ok(await anon.req('/api/movies/12/similar')).data.length > 0));
await test('GET /api/movies/12/trailers (TMDB official)', async () => {
  const j = ok(await anon.req('/api/movies/12/trailers'));
  assert.equal(j.meta.source, 'tmdb');
  assert.equal(j.data[0].type, 'Trailer');
  assert.equal(j.data[0].official, true);
});
await test('GET /api/movies/14/trailers falls back to YouTube search', async () => {
  const j = ok(await anon.req('/api/movies/14/trailers'));
  assert.equal(j.meta.source, 'youtube');
  assert.ok(j.data[0].key && j.data[0].channelTitle);
});
await test('GET /api/tv/301 + season', async () => {
  const { data } = ok(await anon.req('/api/tv/301'));
  assert.ok(data.seasons.length === 3, 'specials filtered');
  const s = ok(await anon.req('/api/tv/301/season/1'));
  assert.equal(s.data.episodes.length, 8);
});
await test('GET /api/person/40', async () => assert.ok(ok(await anon.req('/api/person/40')).data.credits.length));

console.log('\nWhere to watch (regional)');
await test('ET with local availability (id 12: Watchmode + JustWatch)', async () => {
  const { data } = ok(await anon.req('/api/movies/12/providers?region=ET'));
  assert.equal(data.region, 'ET');
  assert.equal(data.regionName, 'Ethiopia');
  assert.equal(data.available, true);
  assert.ok(data.providers.every((p) => p.region === 'ET'), 'only ET providers');
  assert.equal(data.providers.filter((p) => p.name === 'AfriStream').length, 1, 'deduplicated across sources');
});
await test('ET without availability never shows other countries', async () => {
  const { data } = ok(await anon.req('/api/movies/10/providers?region=ET'));
  assert.equal(data.available, false);
  assert.equal(data.providers.length, 0);
  assert.match(data.message, /Ethiopia/);
  assert.ok(data.otherRegions.some((r) => r.code === 'US'), 'other regions listed as info only');
});
await test('US availability merges Watchmode deep links', async () => {
  const { data } = ok(await anon.req('/api/movies/10/providers?region=US'));
  const sf = data.providers.find((p) => p.name === 'StreamFlix');
  assert.equal(sf.source, 'watchmode');
  assert.equal(sf.url, 'https://example.com/streamflix');
  assert.ok(data.providers.some((p) => p.category === 'rent'));
});
await test('Default region resolves to ET', async () => {
  const { data } = ok(await anon.req('/api/movies/10/providers'));
  assert.equal(data.region, 'ET');
});
await test('Invalid region rejected', async () => assert.equal((await anon.req('/api/movies/10/providers?region=Ethiopia')).status, 400));

console.log('\nSearch');
await test('GET /api/search multi', async () => {
  const j = ok(await anon.req('/api/search?q=vault'));
  assert.ok(j.data.some((r) => r.mediaType === 'person') && j.data.some((r) => r.mediaType === 'movie'));
});
await test('GET /api/search type=director filters by department', async () => {
  const j = ok(await anon.req('/api/search?q=test&type=director'));
  assert.ok(j.data.length > 0 && j.data.every((p) => p.knownForDepartment === 'Directing'));
});
await test('GET /api/search no results', async () => assert.equal(ok(await anon.req('/api/search?q=zzzz')).data.length, 0));
await test('GET /api/search requires q', async () => assert.equal((await anon.req('/api/search')).status, 400));
await test('GET /api/search/suggestions', async () => assert.ok(ok(await anon.req('/api/search/suggestions?q=crim')).data.length <= 8));
await test('GET /api/movies/search', async () => assert.ok(ok(await anon.req('/api/movies/search?q=crim')).data.every((m) => m.mediaType === 'movie')));
await test('GET /api/genres', async () => assert.ok(ok(await anon.req('/api/genres')).data.movie.length));

console.log('\nAuth & protection');
for (const [m, p] of [
  ['GET', '/api/watchlist'],
  ['POST', '/api/watchlist'],
  ['DELETE', '/api/watchlist/x'],
  ['POST', '/api/favorites'],
  ['GET', '/api/history'],
  ['GET', '/api/profile'],
]) {
  await test(`${m} ${p} unauthenticated → 401`, async () => {
    const r = await anon.req(p, { method: m, body: m === 'GET' || m === 'DELETE' ? undefined : {} });
    assert.equal(r.status, 401);
    assert.equal(r.json.error.code, 'UNAUTHORIZED');
  });
}
await test('Protected page redirects to /login', async () => {
  const r = await anon.req('/watchlist');
  assert.ok([302, 307].includes(r.status), `status ${r.status}`);
  assert.match(r.headers.get('location'), /\/login/);
});

const stamp = Date.now();
const alice = new Client();
const bob = new Client();
const aliceEmail = `alice${stamp}@test.dev`;

await test('Register validates password strength', async () => {
  const r = await anon.req('/api/auth/register', { method: 'POST', body: { displayName: 'Al', email: 'weak@test.dev', password: 'short' }, ip: '10.1.0.1' });
  assert.equal(r.status, 400);
  assert.ok(r.json.error.details.fields.password);
});
await test('Register alice & bob', async () => {
  assert.equal((await anon.req('/api/auth/register', { method: 'POST', body: { displayName: 'Alice', email: aliceEmail, password: 'Secret123' }, ip: '10.1.0.2' })).status, 201);
  assert.equal((await anon.req('/api/auth/register', { method: 'POST', body: { displayName: 'Bob', email: `bob${stamp}@test.dev`, password: 'Secret123' }, ip: '10.1.0.3' })).status, 201);
});
await test('Duplicate e-mail → 409', async () => {
  assert.equal((await anon.req('/api/auth/register', { method: 'POST', body: { displayName: 'Alice', email: aliceEmail, password: 'Secret123' }, ip: '10.1.0.4' })).status, 409);
});
await test('Wrong password rejected', async () => {
  const c = new Client();
  const { user } = await c.login(aliceEmail, 'Wrong1234');
  assert.equal(user, undefined);
});
await test('Login alice & bob', async () => {
  assert.equal((await alice.login(aliceEmail, 'Secret123')).user.name, 'Alice');
  assert.equal((await bob.login(`bob${stamp}@test.dev`, 'Secret123')).user.name, 'Bob');
});

console.log('\nLibrary');
const snap = (id, mediaType = 'movie', genreIds = [28, 878]) => ({ mediaType, tmdbId: id, title: `Title ${id}`, posterPath: `/poster-${id}.svg`, releaseYear: 2001, genreIds });
let itemId;
let listId;
await test('POST /api/watchlist adds to default list', async () => {
  const r = await alice.req('/api/watchlist', { method: 'POST', body: snap(12) });
  assert.equal(r.status, 201);
  itemId = r.json.data.id;
  assert.equal(r.json.data.status, 'PLANNED');
});
await test('POST /api/watchlist is idempotent', async () => {
  const r = await alice.req('/api/watchlist', { method: 'POST', body: snap(12) });
  assert.equal(r.json.data.id, itemId);
});
await test('POST /api/watchlist rejects bad payload', async () => {
  assert.equal((await alice.req('/api/watchlist', { method: 'POST', body: { mediaType: 'book', tmdbId: -1 } })).status, 400);
});
await test('Create custom watchlist + add TV show to it', async () => {
  const r = await alice.req('/api/watchlists', { method: 'POST', body: { name: 'Weekend' } });
  assert.equal(r.status, 201);
  listId = r.json.data.id;
  const add = await alice.req('/api/watchlist', { method: 'POST', body: { ...snap(301, 'tv', [18]), watchlistId: listId } });
  assert.equal(add.json.data.watchlistId, listId);
});
await test('PATCH status + notes', async () => {
  const { data } = ok(await alice.req(`/api/watchlist/${itemId}`, { method: 'PATCH', body: { status: 'WATCHING', notes: 'Recommended by a friend' } }));
  assert.equal(data.status, 'WATCHING');
  assert.equal(data.notes, 'Recommended by a friend');
});
await test('GET /api/watchlist filters by status/list', async () => {
  assert.equal(ok(await alice.req('/api/watchlist?status=WATCHING')).data.length, 1);
  assert.equal(ok(await alice.req(`/api/watchlist?watchlistId=${listId}`)).data[0].mediaType, 'tv');
});
await test("Bob cannot read, edit or delete Alice's items", async () => {
  assert.equal(ok(await bob.req('/api/watchlist')).data.length, 0);
  assert.equal((await bob.req(`/api/watchlist/${itemId}`, { method: 'PATCH', body: { status: 'DROPPED' } })).status, 404);
  assert.equal((await bob.req(`/api/watchlist/${itemId}`, { method: 'DELETE' })).status, 404);
  assert.equal((await bob.req('/api/watchlist', { method: 'POST', body: { ...snap(5), watchlistId: listId } })).status, 404);
  assert.equal((await bob.req(`/api/watchlists/${listId}`, { method: 'DELETE' })).status, 404);
});
await test('Favorites add/list/remove (movie + tv)', async () => {
  assert.equal((await alice.req('/api/favorites', { method: 'POST', body: snap(20) })).status, 201);
  assert.equal((await alice.req('/api/favorites', { method: 'POST', body: snap(302, 'tv', [18]) })).status, 201);
  const { data } = ok(await alice.req('/api/favorites'));
  assert.equal(data.movies.length, 1);
  assert.equal(data.tv.length, 1);
  ok(await alice.req('/api/favorites?mediaType=tv&tmdbId=302', { method: 'DELETE' }));
});
await test('Mark watched syncs watchlist status + history', async () => {
  assert.equal((await alice.req('/api/history/watched', { method: 'POST', body: snap(12) })).status, 201);
  const wl = ok(await alice.req('/api/watchlist?mediaType=movie')).data.find((i) => i.tmdbId === 12);
  assert.equal(wl.status, 'WATCHED');
  const h = ok(await alice.req('/api/history'));
  assert.equal(h.data.watched[0].tmdbId, 12);
});
await test('Ratings', async () => {
  assert.equal((await alice.req('/api/ratings', { method: 'POST', body: { ...snap(30), rating: 9 } })).status, 201);
  assert.equal((await alice.req('/api/ratings', { method: 'POST', body: { ...snap(31), rating: 11 } })).status, 400);
  assert.equal(ok(await alice.req('/api/ratings')).data[0].rating, 9);
});
await test('Search history saved for signed-in users', async () => {
  ok(await alice.req('/api/search?q=neon&save=1'));
  const h = ok(await alice.req('/api/history'));
  assert.equal(h.data.searches[0].query, 'neon');
  ok(await alice.req('/api/history/searches', { method: 'DELETE' }));
});
await test('Library index reflects state', async () => {
  const { data } = ok(await alice.req('/api/library'));
  assert.ok(data.watchlist['movie:12']);
  assert.ok(data.favorites.includes('movie:20'));
  assert.equal(data.ratings['movie:30'], 9);
  assert.equal(data.watchlists.length, 2);
});
await test('Personalized recommendations exclude seen titles', async () => {
  const j = ok(await alice.req('/api/recommendations?limit=20'));
  assert.equal(j.meta.strategy, 'personalized');
  assert.ok(j.data.length > 0);
  const seen = new Set(['movie:12', 'movie:20', 'movie:30', 'tv:301']);
  assert.ok(j.data.every((r) => !seen.has(`${r.mediaType}:${r.id}`)));
  assert.match(j.data[0].reason, /Because you liked/);
});
await test('Guest recommendations fall back to trending', async () => {
  assert.equal(ok(await anon.req('/api/recommendations')).meta.strategy, 'trending');
});
await test('Profile update (genres, region, avatar) + validation', async () => {
  const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const { data } = ok(await alice.req('/api/profile', { method: 'PATCH', body: { favoriteGenres: [28, 18], preferredRegion: 'us', avatarUrl: tinyPng, bio: 'Hi' } }));
  assert.equal(data.preferredRegion, 'US');
  assert.deepEqual(data.favoriteGenres, [28, 18]);
  assert.equal((await alice.req('/api/profile', { method: 'PATCH', body: { avatarUrl: 'javascript:alert(1)' } })).status, 400);
  const avatar = await alice.req('/api/profile/avatar');
  assert.equal(avatar.status, 200);
  assert.equal(avatar.headers.get('content-type'), 'image/png');
});
await test('Default watchlist cannot be deleted; custom one can', async () => {
  const lists = ok(await alice.req('/api/watchlists')).data;
  const def = lists.find((l) => l.isDefault);
  assert.equal((await alice.req(`/api/watchlists/${def.id}`, { method: 'DELETE' })).status, 400);
  ok(await alice.req(`/api/watchlists/${listId}`, { method: 'DELETE' }));
});
await test('DELETE /api/watchlist/:id', async () => {
  ok(await alice.req(`/api/watchlist/${itemId}`, { method: 'DELETE' }));
  assert.equal((await alice.req(`/api/watchlist/${itemId}`, { method: 'DELETE' })).status, 404);
});

console.log('\nPassword reset');
await test('Forgot password answers generically', async () => {
  const a = await anon.req('/api/auth/forgot-password', { method: 'POST', body: { email: aliceEmail }, ip: '10.2.0.1' });
  const b = await anon.req('/api/auth/forgot-password', { method: 'POST', body: { email: 'nobody@test.dev' }, ip: '10.2.0.1' });
  assert.equal(a.json.data.message, b.json.data.message);
});
await test('Reset with invalid token rejected', async () => {
  const r = await anon.req('/api/auth/reset-password', { method: 'POST', body: { token: 'a'.repeat(64), password: 'NewSecret123' }, ip: '10.2.0.2' });
  assert.equal(r.status, 400);
  assert.equal(r.json.error.code, 'INVALID_TOKEN');
});

console.log('\nFree movies (Internet Archive)');
await test('List returns only openly licensed, de-duplicated films', async () => {
  const { data, meta } = ok(await anon.req('/api/free-films'));
  assert.equal(data.length > 0, true);
  assert.ok(data.every((f) => f.license?.label && f.embedUrl && f.sourceUrl.startsWith('https://archive.org/details/')));
  assert.ok(!data.some((f) => f.id === 'no_licence'), 'unlicensed item filtered');
  assert.ok(!data.some((f) => f.id === 'free_film_1_copy'), 'duplicate filtered');
  assert.equal(meta.source, 'Internet Archive');
  assert.equal(meta.hasNextPage, true);
  assert.ok(!/<[a-z]/i.test(data[0].overview), 'HTML stripped');
});
await test('Search, genre filter and paging', async () => {
  const { data } = ok(await anon.req('/api/free-films?q=Reel%2017'));
  assert.ok(data.some((f) => f.title === 'Public Reel 17'));
  const g = ok(await anon.req('/api/free-films?genre=western')).data;
  assert.ok(g.length > 0 && g.every((f) => f.genres.includes('Western')));
  const p2 = ok(await anon.req('/api/free-films?page=2')).data;
  assert.ok(p2.length > 0);
});
await test('Mislabelled recent uploads are rejected; modern CC indie films kept', async () => {
  assert.equal(ok(await anon.req('/api/free-films?q=Haider')).data.length, 0, 'recent film with fake CC0 label');
  assert.equal(ok(await anon.req('/api/free-films?q=Iron%20Garden')).data.length, 0, 'widely released film with CC label');
  assert.equal((await anon.req('/api/free-films/fake_pd_2014')).status, 404);
  assert.equal((await anon.req('/api/free-films/commercial_cc')).status, 404);
  const modern = ok(await anon.req('/api/free-films?era=modern')).data;
  assert.deepEqual(modern.map((f) => f.id), ['crimson_horizon_12']);
  const classic = ok(await anon.req('/api/free-films?era=classic')).data;
  assert.ok(classic.length > 0 && classic.every((f) => f.year <= 1977));
});
await test('Invalid filters are rejected', async () => {
  assert.equal((await anon.req('/api/free-films?genre=nope')).status, 400);
  assert.equal((await anon.req('/api/free-films?sort=random')).status, 400);
  assert.equal((await anon.req('/api/free-films?era=future')).status, 400);
});
await test('Film details; unlicensed and malformed ids are 404', async () => {
  const { data } = ok(await anon.req('/api/free-films/free_film_3'));
  assert.equal(data.title, 'Public Reel 3');
  assert.equal(data.runtime, 73);
  assert.equal((await anon.req('/api/free-films/no_licence')).status, 404);
  assert.equal((await anon.req('/api/free-films/does_not_exist')).status, 404);
  assert.equal((await anon.req('/api/free-films/..%2F..%2Fetc')).status, 404);
});

console.log('\nRate limiting');
await test('Strict auth endpoints throttle after 15 POSTs / 15 min', async () => {
  let last;
  for (let i = 0; i < 16; i += 1) {
    last = await anon.req('/api/auth/forgot-password', { method: 'POST', body: { email: 'x@test.dev' }, ip: '10.9.9.9' });
  }
  assert.equal(last.status, 429);
  assert.ok(last.headers.get('retry-after'));
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
