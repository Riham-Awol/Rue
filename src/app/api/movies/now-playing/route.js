import { route, ok, paginationMeta } from '@/lib/api-response';
import { parse, pageSchema } from '@/lib/validation';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (req) => {
  const page = parse(pageSchema, req.nextUrl.searchParams.get('page') ?? undefined);
  const data = await tmdb.getMovieList('now_playing', { page });
  return ok(data.results, { meta: paginationMeta(data.page, data.totalPages, data.totalResults), cacheSeconds: TTL.short });
});
