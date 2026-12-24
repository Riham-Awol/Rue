import { z } from 'zod';
import { route, ok, paginationMeta } from '@/lib/api-response';
import { parse, searchParamsToObject } from '@/lib/validation';
import { searchFreeFilms, FREE_GENRES, FREE_SORTS, FREE_ERAS } from '@/lib/services/archive.service';
import { TTL } from '@/lib/cache';

const schema = z.object({
  page: z.coerce.number().int().min(1).max(100).default(1),
  q: z.string().trim().max(80).optional().default(''),
  genre: z.enum(['', ...FREE_GENRES.map((g) => g.slug)]).optional().default(''),
  era: z.enum(['', ...Object.keys(FREE_ERAS)]).optional().default(''),
  sort: z.enum(Object.keys(FREE_SORTS)).optional().default('popular'),
});

export const GET = route(async (req) => {
  const params = parse(schema, searchParamsToObject(req.nextUrl.searchParams));
  const data = await searchFreeFilms(params);
  return ok(data.results, {
    meta: { ...paginationMeta(data.page, data.totalPages, data.totalResults), source: 'Edition-verified official sources' },
    cacheSeconds: TTL.medium,
  });
});
