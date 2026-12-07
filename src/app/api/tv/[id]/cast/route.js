import { route, ok } from '@/lib/api-response';
import { parse, tmdbIdSchema } from '@/lib/validation';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (_req, { params }) => {
  const id = parse(tmdbIdSchema, (await params).id);
  const show = await tmdb.getTvDetails(id);
  return ok({ cast: show.cast, directors: show.directors, writers: show.writers, createdBy: show.createdBy }, { cacheSeconds: TTL.long });
});
