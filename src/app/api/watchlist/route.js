import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse, readJson, addWatchlistItemSchema, watchStatusSchema, mediaTypeSchema, searchParamsToObject } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

const querySchema = z.object({
  watchlistId: z.string().max(40).optional(),
  status: watchStatusSchema.optional(),
  mediaType: mediaTypeSchema.optional(),
});

// GET /api/watchlist?watchlistId=&status=&mediaType=
export const GET = route(async (req) => {
  const user = await requireUser();
  const q = parse(querySchema, searchParamsToObject(req.nextUrl.searchParams));
  const [items, watchlists] = await Promise.all([lib.getWatchlistItems(user.id, q), lib.listWatchlists(user.id)]);
  return ok(items, { meta: { watchlists, count: items.length } });
});

// POST /api/watchlist  { mediaType, tmdbId, title, posterPath, releaseYear, genreIds, watchlistId?, status?, notes? }
export const POST = route(async (req) => {
  const user = await requireUser();
  const data = parse(addWatchlistItemSchema, await readJson(req));
  return ok(await lib.addToWatchlist(user.id, data), { status: 201 });
});
