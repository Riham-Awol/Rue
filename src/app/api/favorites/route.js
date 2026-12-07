import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse, readJson, titleSnapshotSchema, mediaTypeSchema, tmdbIdSchema, searchParamsToObject } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await lib.listFavorites(user.id));
});

// POST /api/favorites { mediaType, tmdbId, title, posterPath, releaseYear, genreIds }
export const POST = route(async (req) => {
  const user = await requireUser();
  const data = parse(titleSnapshotSchema, await readJson(req));
  return ok(await lib.addFavorite(user.id, data), { status: 201 });
});

// DELETE /api/favorites?mediaType=movie&tmdbId=123
export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { mediaType, tmdbId } = parse(
    z.object({ mediaType: mediaTypeSchema, tmdbId: tmdbIdSchema }),
    searchParamsToObject(req.nextUrl.searchParams),
  );
  await lib.removeFavorite(user.id, mediaType, tmdbId);
  return ok({ mediaType, tmdbId, removed: true });
});
