import clsx from 'clsx';

export const cn = (...args) => clsx(...args);

export function formatRuntime(minutes) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m ? `${m}m` : ''}`.trim() : `${m}m`;
}

export function formatDate(date, opts = { year: 'numeric', month: 'short', day: 'numeric' }) {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
}

export function formatMoney(n) {
  if (!n) return null;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

export const mediaHref = (item) =>
  item.mediaType === 'person' ? `/person/${item.id}` : `/${item.mediaType === 'tv' ? 'tv' : 'movies'}/${item.id}`;

export const libKey = (mediaType, tmdbId) => `${mediaType}:${tmdbId}`;

/** Snapshot sent to the API when saving a title to a personal list. */
export function toSnapshot(item) {
  return {
    mediaType: item.mediaType,
    tmdbId: item.id ?? item.tmdbId,
    title: item.title,
    posterPath: item.posterPath ?? null,
    releaseYear: item.year ?? item.releaseYear ?? null,
    genreIds: item.genreIds ?? (item.genres ? item.genres.map((g) => g.id) : []),
    ...(item.imdbId ? { imdbId: item.imdbId } : {}),
  };
}

/** fetch wrapper for our own API: returns `data` or throws with the API message. */
export async function api(url, { method = 'GET', body, signal } = {}) {
  const res = await fetch(url, {
    method,
    signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* empty */
  }
  if (!res.ok || !json?.success) {
    const err = new Error(json?.error?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = json?.error?.code;
    err.details = json?.error?.details;
    throw err;
  }
  return { data: json.data, meta: json.meta };
}
