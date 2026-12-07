import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse, tmdbIdSchema } from '@/lib/validation';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (_req, { params }) => {
  const p = await params;
  const id = parse(tmdbIdSchema, p.id);
  const season = parse(z.coerce.number().int().min(0).max(500), p.season);
  return ok(await tmdb.getTvSeason(id, season), { cacheSeconds: TTL.medium });
});
