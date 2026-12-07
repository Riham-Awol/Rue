import { route, ok, paginationMeta, fail } from '@/lib/api-response';
import { parse, discoverSchema, searchParamsToObject, MOVIE_SORTS } from '@/lib/validation';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (req) => {
  const f = parse(discoverSchema, { ...searchParamsToObject(req.nextUrl.searchParams), mediaType: 'movie' });
  if (f.sort && !MOVIE_SORTS.includes(f.sort)) return fail(400, 'VALIDATION_ERROR', 'Unsupported sort option');
  const data = await tmdb.discover('movie', f);
  return ok(data.results, { meta: paginationMeta(data.page, data.totalPages, data.totalResults), cacheSeconds: TTL.short });
});
