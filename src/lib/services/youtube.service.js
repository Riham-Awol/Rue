// YouTube Data API — official trailer discovery. Embeds are rendered with the
// standard YouTube iframe player (youtube-nocookie.com) per YouTube ToS.
// Search costs 100 quota units, so results are cached for 24h and only used
// when TMDB has no trailer for a title.
import 'server-only';
import { config } from '../config';
import { cache, TTL } from '../cache';
import { fetchJson, buildUrl } from '../http';

const PROVIDER = 'YouTube';
export const isYoutubeConfigured = () => config.youtube.enabled;

const decode = (s = '') =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

export function normalizeYoutubeSearch(payload, title) {
  const titleWords = String(title || '')
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 2);
  return (payload?.items || [])
    .filter((it) => it.id?.videoId)
    .map((it) => ({
      key: it.id.videoId,
      name: decode(it.snippet?.title),
      type: /teaser/i.test(it.snippet?.title) ? 'Teaser' : 'Trailer',
      official: /official/i.test(it.snippet?.title || ''),
      publishedAt: it.snippet?.publishedAt || null,
      channelTitle: decode(it.snippet?.channelTitle) || null,
      source: 'youtube',
    }))
    .filter((v) => /trailer|teaser/i.test(v.name))
    .filter((v) => !titleWords.length || titleWords.some((w) => v.name.toLowerCase().includes(w)))
    .sort((a, b) => Number(b.official) - Number(a.official));
}

/** Search YouTube for official trailers. Returns [] on any failure. */
export async function searchTrailers({ title, year, mediaType = 'movie' }) {
  if (!config.youtube.enabled || !title) return [];
  const q = `${title} ${year || ''} official ${mediaType === 'tv' ? 'series ' : ''}trailer`.replace(/\s+/g, ' ').trim();
  try {
    return await cache.wrap(`yt:${q.toLowerCase()}`, TTL.day, async () => {
      const url = buildUrl(config.youtube.baseUrl, '/search', {
        part: 'snippet',
        q,
        type: 'video',
        videoEmbeddable: 'true',
        maxResults: 6,
        safeSearch: 'moderate',
        key: config.youtube.apiKey,
      });
      const payload = await fetchJson(PROVIDER, url, { revalidate: TTL.day, timeoutMs: 6000, retries: 0 });
      return normalizeYoutubeSearch(payload, title);
    });
  } catch (err) {
    console.warn(`[youtube] trailer search failed: ${err.message}`);
    return [];
  }
}
