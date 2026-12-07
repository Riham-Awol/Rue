import { z } from 'zod';
import { route, ok, paginationMeta } from '@/lib/api-response';
import { parse, pageSchema, searchParamsToObject } from '@/lib/validation';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

const schema = z.object({ page: pageSchema, window: z.enum(['day', 'week']).default('week') });

export const GET = route(async (req) => {
  const { page, window } = parse(schema, searchParamsToObject(req.nextUrl.searchParams));
  const data = await tmdb.getTrending({ mediaType: 'movie', window, page });
  return ok(data.results, { meta: paginationMeta(data.page, data.totalPages, data.totalResults), cacheSeconds: TTL.short });
});
