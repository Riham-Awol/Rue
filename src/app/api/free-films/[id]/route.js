import { route, ok } from '@/lib/api-response';
import { getFreeFilm } from '@/lib/services/archive.service';
import { TTL } from '@/lib/cache';

export const GET = route(async (_req, { params }) => {
  const { id } = await params;
  return ok(await getFreeFilm(id), { cacheSeconds: TTL.medium });
});
