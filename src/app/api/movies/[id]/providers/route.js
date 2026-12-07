import { route, ok } from '@/lib/api-response';
import { parse, tmdbIdSchema, regionSchema } from '@/lib/validation';
import { getAvailability } from '@/lib/services/streaming-availability.service';
import { resolveRegion } from '@/lib/region.server';

// GET /api/movies/:id/providers?region=ET
export const GET = route(async (req, { params }) => {
  const id = parse(tmdbIdSchema, (await params).id);
  const explicit = req.nextUrl.searchParams.get('region');
  const region = explicit ? parse(regionSchema, explicit) : await resolveRegion();
  return ok(await getAvailability({ mediaType: 'movie', tmdbId: id, region }));
});
