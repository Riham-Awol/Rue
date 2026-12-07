import { route, ok } from '@/lib/api-response';
import { parse, tmdbIdSchema } from '@/lib/validation';
import { getTrailers } from '@/lib/services/catalog.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (_req, { params }) => {
  const id = parse(tmdbIdSchema, (await params).id);
  const { source, videos } = await getTrailers('movie', id);
  return ok(videos, { meta: { source }, cacheSeconds: TTL.long });
});
