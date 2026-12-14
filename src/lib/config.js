// Server-only configuration. Never import this from client components:
// it reads private API keys from the environment.
import 'server-only';

const trim = (v) => (typeof v === 'string' ? v.trim() : '');

export const config = {
  tmdb: {
    baseUrl: trim(process.env.TMDB_BASE_URL) || 'https://api.themoviedb.org/3',
    apiKey: trim(process.env.TMDB_API_KEY),
    readToken: trim(process.env.TMDB_READ_ACCESS_TOKEN),
    get enabled() {
      return Boolean(this.apiKey || this.readToken);
    },
  },
  omdb: {
    baseUrl: trim(process.env.OMDB_BASE_URL) || 'https://www.omdbapi.com',
    apiKey: trim(process.env.OMDB_API_KEY),
    get enabled() {
      return Boolean(this.apiKey);
    },
  },
  youtube: {
    baseUrl: trim(process.env.YOUTUBE_BASE_URL) || 'https://www.googleapis.com/youtube/v3',
    apiKey: trim(process.env.YOUTUBE_API_KEY),
    get enabled() {
      return Boolean(this.apiKey);
    },
  },
  watchmode: {
    baseUrl: trim(process.env.WATCHMODE_BASE_URL) || 'https://api.watchmode.com/v1',
    apiKey: trim(process.env.WATCHMODE_API_KEY),
    get enabled() {
      return Boolean(this.apiKey);
    },
  },
  // Internet Archive: public, keyless API. Only used for its curated, openly
  // licensed feature-film collection.
  archive: {
    baseUrl: trim(process.env.ARCHIVE_BASE_URL) || 'https://archive.org',
  },
  defaultRegion: (trim(process.env.DEFAULT_REGION) || 'ET').toUpperCase(),
  // On Vercel the production domain is detected automatically when APP_URL is unset.
  appUrl:
    trim(process.env.APP_URL) ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000'),
};
