// Image helpers usable on both server and client.
// Overridable for offline testing against the mock provider server.
const TMDB_IMG = process.env.NEXT_PUBLIC_TMDB_IMAGE_BASE || 'https://image.tmdb.org/t/p';

export const POSTER = { sm: 'w185', md: 'w342', lg: 'w500', xl: 'w780' };
export const BACKDROP = { sm: 'w300', md: 'w780', lg: 'w1280', xl: 'original' };
export const PROFILE = { sm: 'w185', md: 'h632' };
export const LOGO = { sm: 'w92', md: 'w185' };

export function tmdbImage(path, size = 'w342') {
  if (!path || typeof path !== 'string') return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${TMDB_IMG}/${size}${path}`;
}

export function youtubeThumb(key, quality = 'hqdefault') {
  return key ? `https://i.ytimg.com/vi/${key}/${quality}.jpg` : null;
}
