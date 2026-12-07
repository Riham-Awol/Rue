import { route, ok } from '@/lib/api-response';
import { parse, tmdbIdSchema } from '@/lib/validation';
import { getMovie } from '@/lib/services/catalog.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (_req, { params }) => {
  const id = parse(tmdbIdSchema, (await params).id);
  return ok(await getMovie(id), { cacheSeconds: TTL.medium });
});
