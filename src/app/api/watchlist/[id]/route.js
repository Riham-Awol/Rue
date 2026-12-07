import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse, readJson, updateWatchlistItemSchema } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

const idSchema = z.string().min(1).max(40);

// PATCH /api/watchlist/:id  { status?, notes?, watchlistId? }
export const PATCH = route(async (req, { params }) => {
  const user = await requireUser();
  const id = parse(idSchema, (await params).id);
  const data = parse(updateWatchlistItemSchema, await readJson(req));
  return ok(await lib.updateWatchlistItem(user.id, id, data));
});

// DELETE /api/watchlist/:id
export const DELETE = route(async (_req, { params }) => {
  const user = await requireUser();
  const id = parse(idSchema, (await params).id);
  await lib.removeWatchlistItem(user.id, id);
  return ok({ id, removed: true });
});
