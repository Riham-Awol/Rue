// Historical module name retained for existing callers. Playback is fail-closed.
import { notFound } from '@/lib/errors';
import { VERIFIED_FILMS, filterVerifiedFilms, matchVerifiedFilm } from './verified-films';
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

const base = () => 'https://archive.org';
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
    embedUrl: null, // Search metadata is not permission to embed.
    sourceUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
  };
}


export function vetRule(film) { return !!film && VERIFIED_FILMS.some((entry) => entry.id === film.id && entry.source === film.source && entry.sourceUrl === film.sourceUrl); }
export async function isTrustworthy(film) { return vetRule(film); }
export function sanitizeTerms(q) {
  return String(q ?? '').normalize('NFKC').replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\b(AND|OR|NOT|TO)\b/g, ' ').replace(/\s+/g, ' ').trim().slice(0,80);
}
export async function searchFreeFilms(params = {}) { return filterVerifiedFilms(params); }
export async function getFreeFilm(id) {
  if (!isValidArchiveId(id)) throw notFound('Film');
  const film = VERIFIED_FILMS.find((f) => f.id === id);
  if (!film) throw notFound('Film');
  return film;
}
export async function getRelatedFreeFilms(film, limit = 12) {
  return VERIFIED_FILMS.filter((f) => f.id !== film.id).slice(0, limit);
}
export async function findFreeCopy({title, year}) { return matchVerifiedFilm(title, year); }
