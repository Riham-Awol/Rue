import { route, ok } from '@/lib/api-response';
import { parse, tmdbIdSchema } from '@/lib/validation';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (_req, { params }) => {
  const id = parse(tmdbIdSchema, (await params).id);
  return ok(await tmdb.getPerson(id), { cacheSeconds: TTL.long });
});
