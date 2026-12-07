import { z } from 'zod';
import { route, ok, paginationMeta } from '@/lib/api-response';
import { parse, pageSchema, searchParamsToObject } from '@/lib/validation';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

const schema = z.object({
  page: pageSchema,
  window: z.enum(['day', 'week']).default('week'),
  mediaType: z.enum(['all', 'movie', 'tv']).default('all'),
});

export const GET = route(async (req) => {
  const q = parse(schema, searchParamsToObject(req.nextUrl.searchParams));
  const data = await tmdb.getTrending(q);
  const results = data.results.filter((r) => r.mediaType !== 'person');
  return ok(results, { meta: paginationMeta(data.page, data.totalPages, data.totalResults), cacheSeconds: TTL.short });
});
