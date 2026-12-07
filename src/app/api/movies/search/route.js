import { route, ok, paginationMeta } from '@/lib/api-response';
import { parse, searchSchema, searchParamsToObject } from '@/lib/validation';
import { searchCatalog } from '@/lib/services/movie-search.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (req) => {
  const q = parse(searchSchema, { ...searchParamsToObject(req.nextUrl.searchParams), type: 'movie' });
  const data = await searchCatalog(q);
  return ok(data.results, { meta: paginationMeta(data.page, data.totalPages, data.totalResults), cacheSeconds: TTL.short });
});
