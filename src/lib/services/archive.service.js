// Internet Archive "Feature Films" collection (archive.org/details/feature_films).
//
// Only items that carry an explicit public-domain or Creative Commons licence
// are ever returned, so everything CineVault plays here is legally free to
// watch. Playback uses the Internet Archive's own embeddable player; CineVault
// never re-hosts or proxies the video files.
import { config } from '@/lib/config';
import { cache, TTL } from '@/lib/cache';
import { fetchJson } from '@/lib/http';
import { notFound } from '@/lib/errors';
import * as tmdb from '@/lib/services/tmdb.service';

const PROVIDER = 'Internet Archive';
const PAGE_SIZE = 24;
const MAX_PAGES = 100;
const FIELDS = ['identifier', 'title', 'year', 'runtime', 'description', 'subject', 'licenseurl', 'downloads', 'creator', 'language'];

const BASE_QUERY = [
  'collection:feature_films',
  'mediatype:movies',
  'licenseurl:[* TO *]',
  // Keep the catalog family-friendly.
  '-subject:(exploitation OR sexploitation OR erotic OR erotica OR adult OR nudity OR nudist OR nudism OR "sex hygiene" OR burlesque OR stag)',
  '-title:(sex OR nudist OR naked OR nude OR erotic)',
].join(' AND ');

export const FREE_GENRES = [
  { slug: 'comedy', label: 'Comedy', q: '(comedy OR comedies)' },
  { slug: 'horror', label: 'Horror', q: '(horror)' },
  { slug: 'sci-fi', label: 'Sci-Fi', q: '("science fiction" OR "sci-fi" OR scifi)' },
  { slug: 'drama', label: 'Drama', q: '(drama)' },
  { slug: 'noir', label: 'Film Noir', q: '("film noir" OR noir)' },
  { slug: 'mystery', label: 'Mystery', q: '(mystery OR thriller OR suspense)' },
  { slug: 'western', label: 'Western', q: '(western OR westerns)' },
  { slug: 'crime', label: 'Crime', q: '(crime OR gangster)' },
  { slug: 'adventure', label: 'Adventure', q: '(adventure OR action)' },
  { slug: 'animation', label: 'Animation', q: '(animation OR animated OR cartoon)' },
  { slug: 'silent', label: 'Silent Era', q: '("silent film" OR silent)' },
  { slug: 'war', label: 'War', q: '(war)' },
];

export const FREE_ERAS = {
  classic: { label: 'Classics (before 1978)', q: 'year:[1870 TO 1977]' },
  modern: { label: 'Modern & indie (1978+)', q: 'year:[1978 TO 2100]' },
};

export const FREE_SORTS = {
  popular: 'downloads desc',
  newest: 'year desc',
  oldest: 'year asc',
  title: 'titleSorter asc',
};

const base = () => config.archive.baseUrl.replace(/\/$/, '');
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
export const isValidArchiveId = (id) => typeof id === 'string' && ID_RE.test(id);

// ---------- normalisation ----------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

export function toPlainText(value, max = 1200) {
  const raw = Array.isArray(value) ? value.join('\n') : String(value ?? '');
  const text = raw
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/gi, (m, e) => {
      if (e[0] === '#') {
        const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 40))}…`;
}

/** "1:17:26", "20:33", "73 min", "01:12:00" → minutes */
export function parseRuntime(value) {
  const v = String(Array.isArray(value) ? value[0] : value ?? '').trim().toLowerCase();
  if (!v) return null;
  let m;
  if ((m = v.match(/^(\d{1,2}):(\d{2}):(\d{2})/))) return Number(m[1]) * 60 + Number(m[2]) + (Number(m[3]) >= 30 ? 1 : 0);
  if ((m = v.match(/^(\d{1,3}):(\d{2})$/))) return Number(m[1]) + (Number(m[2]) >= 30 ? 1 : 0);
  if ((m = v.match(/(\d+)\s*h(?:ours?|rs?)?\s*(\d+)?/))) return Number(m[1]) * 60 + Number(m[2] || 0);
  if ((m = v.match(/^(\d{1,3})\s*(m|min|mins|minutes)?\b/))) return Number(m[1]);
  return null;
}

/** Human label for a Creative Commons / public-domain licence URL, or null if not an open licence. */
export function licenseInfo(url) {
  const u = String(Array.isArray(url) ? url[0] : url ?? '').trim();
  const m = u.match(/^https?:\/\/(?:www\.)?creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)(?:\/([\d.]+))?/i);
  if (!m) return null;
  const [, kind, code, version] = m;
  const href = u.replace(/^http:/, 'https:');
  if (kind.toLowerCase() === 'publicdomain' || code.toLowerCase() === 'publicdomain') {
    if (code.toLowerCase() === 'zero') return { label: 'CC0 · Public domain', short: 'Public domain', url: href, kind: 'pd' };
    return { label: 'Public domain', short: 'Public domain', url: href, kind: 'pd' };
  }
  return { label: `CC ${code.toUpperCase()}${version ? ` ${version}` : ''}`, short: `CC ${code.toUpperCase()}`, url: href, kind: 'cc' };
}

// Archive uploaders tag items with housekeeping words that aren't genres.
const JUNK_TAGS = /^(pd ?movies?|public ?domain|feature ?films?|films?|movies?|full ?movie|classic ?movies?|\d{4}s?|b&w|black and white|color|colour|sound|silent film|english)$/i;

const first = (v) => (Array.isArray(v) ? v[0] : v);
const asList = (v) =>
  (Array.isArray(v) ? v : v ? String(v).split(/[;,]/) : [])
    .map((s) => String(s).trim())
    .filter((s) => s && s.length < 40);

function cleanTitle(t) {
  return (
    toPlainText(first(t) || '', 200)
      .replace(/\s+/g, ' ')
      // "Rockstar ( 2011)" / "Film [full film]" → "Rockstar" / "Film"
      .replace(/\s*[([]\s*(\d{4}|full (film|movie)|hd|720p|1080p)\s*[)\]]\s*/gi, ' ')
      .trim() || 'Untitled'
  );
}

export function normalizeArchiveDoc(doc) {
  const license = licenseInfo(doc.licenseurl);
  if (!doc?.identifier || !license) return null;
  const id = String(doc.identifier);
  const year = parseInt(first(doc.year) ?? String(first(doc.date) ?? '').slice(0, 4), 10);
  return {
    id,
    source: 'archive',
    title: cleanTitle(doc.title),
    year: Number.isFinite(year) && year > 1870 && year < 2100 ? year : null,
    runtime: parseRuntime(doc.runtime),
    overview: toPlainText(doc.description, 600),
    genres: [
      ...new Set(
        asList(doc.subject)
          .filter((t) => !JUNK_TAGS.test(t))
          .map((t) => t.charAt(0).toUpperCase() + t.slice(1)),
      ),
    ].slice(0, 5),
    creator: doc.creator ? toPlainText(first(doc.creator), 120) : null,
    license,
    downloads: Number(doc.downloads) || 0,
    thumbnail: `${base()}/services/img/${encodeURIComponent(id)}`,
    embedUrl: `${base()}/embed/${encodeURIComponent(id)}`,
    sourceUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
  };
}

// ---------- vetting ----------
//
// Archive licence fields are entered by uploaders and are sometimes wrong:
// recent studio films get uploaded with a fake "public domain" / CC0 label.
// So a licence alone is not trusted:
//  • before 1978: public-domain / CC claims are accepted (classic era);
//  • 1978 and later: "public domain" / CC0 claims are rejected (films that
//    recent are almost never public domain) unless the title is a known,
//    creator-released open film; Creative Commons licences are accepted only
//    when the film is not a widely released commercial title on TMDB;
//  • unknown year: rejected.
const PD_CUTOFF_YEAR = 1977;
const COMMERCIAL_VOTES = 150;
// Well-known films their creators released under open licences.
const KNOWN_OPEN_FILMS = new Set(
  [
    'Sita Sings the Blues', 'Big Buck Bunny', 'Sintel', 'Tears of Steel', 'Elephants Dream', 'Cosmos Laundromat',
    'Cosmos Laundromat: First Cycle', 'Caminandes', 'Agent 327: Operation Barbershop', 'Sprite Fright', 'Coffee Run',
    'Star Wreck: In the Pirkinning', 'Iron Sky Signal', 'Valkaama',
  ].map((t) => normTitle(t)),
);

function normTitle(t) {
  return String(t || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^(the|a|an)\s+/, '')
    .replace(/[^a-z0-9]+/g, '');
}

const isKnownOpen = (film) => [...KNOWN_OPEN_FILMS].some((k) => normTitle(film.title).startsWith(k));

/** Is this a widely released commercial film according to TMDB? Fails closed. */
async function looksCommercial(film) {
  if (!tmdb.isTmdbConfigured()) return true;
  try {
    const { results } = await tmdb.search('movie', { q: film.title });
    const want = normTitle(film.title);
    return results.some(
      (r) => normTitle(r.title) === want && (!r.year || Math.abs(r.year - film.year) <= 1) && (r.voteCount ?? 0) >= COMMERCIAL_VOTES,
    );
  } catch {
    return true;
  }
}

/** Synchronous rules; returns true / false, or 'check' when TMDB must be consulted. */
export function vetRule(film) {
  if (!film) return false;
  if (isKnownOpen(film)) return true;
  if (!film.year) return false;
  if (film.year <= PD_CUTOFF_YEAR) return true;
  if (film.license.kind === 'pd') return false;
  return 'check';
}

export async function isTrustworthy(film) {
  const rule = vetRule(film);
  if (rule !== 'check') return rule;
  return cache.wrap(`archive:vet:${film.id}`, TTL.day, async () => !(await looksCommercial(film)));
}

async function vetAll(films) {
  const ok = await Promise.all(films.map((f) => isTrustworthy(f)));
  return films.filter((_, i) => ok[i]);
}

const dedupeKey = (f) => `${f.title.toLowerCase().replace(/[^a-z0-9]+/g, '')}|${f.year ?? ''}`;

// ---------- queries ----------

/** Remove Lucene syntax so user input can't change the query structure. */
export function sanitizeTerms(q) {
  return String(q ?? '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\b(AND|OR|NOT|TO)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

async function advancedSearch(query, { page = 1, rows = PAGE_SIZE, sort = FREE_SORTS.popular } = {}) {
  const url = new URL(`${base()}/advancedsearch.php`);
  url.searchParams.set('q', query);
  for (const f of FIELDS) url.searchParams.append('fl[]', f);
  url.searchParams.append('sort[]', sort);
  url.searchParams.set('rows', String(rows));
  url.searchParams.set('page', String(page));
  url.searchParams.set('output', 'json');
  const json = await fetchJson(PROVIDER, url.toString(), { revalidate: TTL.long, timeoutMs: 9000 });
  const res = json?.response || { numFound: 0, docs: [] };
  return { total: Number(res.numFound) || 0, docs: Array.isArray(res.docs) ? res.docs : [] };
}

function buildQuery({ q, genre, era } = {}) {
  const parts = [BASE_QUERY];
  if (FREE_ERAS[era]) parts.push(FREE_ERAS[era].q);
  const terms = sanitizeTerms(q);
  if (terms) parts.push(`(title:(${terms}) OR subject:(${terms}))`);
  const g = FREE_GENRES.find((x) => x.slug === genre);
  if (g) parts.push(`subject:${g.q}`);
  return parts.join(' AND ');
}

/** Paginated list of openly licensed feature films. */
export async function searchFreeFilms({ q = '', genre = '', era = '', sort = 'popular', page = 1 } = {}) {
  const sortExpr = FREE_SORTS[sort] || FREE_SORTS.popular;
  const query = buildQuery({ q, genre, era });
  const key = `archive:list:${query}:${sortExpr}:${page}`;
  return cache.wrap(key, TTL.long, async () => {
    const { total, docs } = await advancedSearch(query, { page, sort: sortExpr });
    const seen = new Set();
    const results = [];
    for (const doc of docs) {
      const film = normalizeArchiveDoc(doc);
      if (!film) continue;
      const k = dedupeKey(film);
      if (seen.has(k)) continue;
      seen.add(k);
      results.push(film);
    }
    results.splice(0, results.length, ...(await vetAll(results)));
    const totalPages = Math.min(MAX_PAGES, Math.max(1, Math.ceil(total / PAGE_SIZE)));
    return { page, totalPages, totalResults: total, results };
  });
}

/** One film with full metadata. Throws 404 unless it is an openly licensed item of the feature-film collection. */
export async function getFreeFilm(id) {
  if (!isValidArchiveId(id)) throw notFound('Film');
  return cache.wrap(`archive:item:${id}`, TTL.long, async () => {
    const json = await fetchJson(PROVIDER, `${base()}/metadata/${encodeURIComponent(id)}`, { revalidate: TTL.long, timeoutMs: 9000 });
    const meta = json?.metadata;
    const collections = asList(meta?.collection).map((c) => c.toLowerCase());
    if (!meta || json.is_dark || meta.mediatype !== 'movies' || !collections.includes('feature_films')) throw notFound('Film');
    const film = normalizeArchiveDoc({ ...meta, downloads: json.item?.downloads });
    if (!film || !(await isTrustworthy(film))) throw notFound('Film');
    return {
      ...film,
      overview: toPlainText(meta.description, 2000),
      language: meta.language ? toPlainText(first(meta.language), 40) : null,
      color: meta.color ? toPlainText(first(meta.color), 30) : null,
      sound: meta.sound ? toPlainText(first(meta.sound), 30) : null,
    };
  });
}

/** Other free films that share the first subject. */
export async function getRelatedFreeFilms(film, limit = 12) {
  const subject = sanitizeTerms(film.genres?.[0] || '');
  const query = subject ? `${BASE_QUERY} AND subject:("${subject}")` : BASE_QUERY;
  return cache.wrap(`archive:related:${film.id}`, TTL.long, async () => {
    const { docs } = await advancedSearch(query, { rows: limit + 10 });
    const seen = new Set([dedupeKey(film)]);
    const out = [];
    for (const doc of docs) {
      const f = normalizeArchiveDoc(doc);
      if (!f || f.id === film.id || seen.has(dedupeKey(f))) continue;
      seen.add(dedupeKey(f));
      out.push(f);
    }
    return (await vetAll(out)).slice(0, limit);
  });
}


/**
 * Find a free, openly licensed copy of a TMDB movie by exact title + year (±1).
 * Returns null when there's no confident match — never guesses.
 */
export async function findFreeCopy({ title, year }) {
  const terms = sanitizeTerms(title);
  if (!terms || !year) return null;
  const query = `${BASE_QUERY} AND title:(${terms}) AND year:[${year - 1} TO ${year + 1}]`;
  return cache.wrap(`archive:match:${normTitle(title)}:${year}`, TTL.day, async () => {
    const { docs } = await advancedSearch(query, { rows: 10 });
    const want = normTitle(title);
    const candidates = docs.map(normalizeArchiveDoc).filter((f) => f && normTitle(f.title) === want && f.year && Math.abs(f.year - year) <= 1);
    return (await vetAll(candidates))[0] || null;
  });
}
