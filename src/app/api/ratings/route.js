import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse, readJson, ratingSchema, mediaTypeSchema, tmdbIdSchema, searchParamsToObject } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await lib.listRatings(user.id));
});

// POST /api/ratings { mediaType, tmdbId, title, rating(1-10), ... }
export const POST = route(async (req) => {
  const user = await requireUser();
  const data = parse(ratingSchema, await readJson(req));
  return ok(await lib.setRating(user.id, data), { status: 201 });
});

export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { mediaType, tmdbId } = parse(
    z.object({ mediaType: mediaTypeSchema, tmdbId: tmdbIdSchema }),
    searchParamsToObject(req.nextUrl.searchParams),
  );
  await lib.removeRating(user.id, mediaType, tmdbId);
  return ok({ removed: true });
});
