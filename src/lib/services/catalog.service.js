// Orchestrates providers into page-ready detail objects.
import 'server-only';
import * as tmdb from './tmdb.service';
import * as omdb from './omdb.service';
import * as youtube from './youtube.service';

/** Movie details from TMDB enriched with OMDb (IMDb rating, awards…). */
export async function getMovie(id) {
  const movie = await tmdb.getMovieDetails(id);
  const extra = await omdb.getByImdbId(movie.imdbId);
  return { ...movie, omdb: extra };
}

export async function getTv(id) {
  const show = await tmdb.getTvDetails(id);
  const extra = await omdb.getByImdbId(show.imdbId);
  return { ...show, omdb: extra };
}

/**
 * Official trailers: TMDB's curated YouTube videos first; YouTube search is
 * only used as a fallback when TMDB has none (saves API quota).
 */
export async function getTrailers(mediaType, id, { title, year, tmdbVideos } = {}) {
  let videos = tmdbVideos;
  if (!videos) {
    videos = mediaType === 'tv' ? await tmdb.getTvVideos(id) : await tmdb.getMovieVideos(id);
  }
  if (videos.length) return { source: 'tmdb', videos };

  if (!title) {
    const details = mediaType === 'tv' ? await tmdb.getTvDetails(id) : await tmdb.getMovieDetails(id);
    title = details.title;
    year = details.year;
  }
  const found = await youtube.searchTrailers({ title, year, mediaType });
  return { source: found.length ? 'youtube' : 'none', videos: found };
}
