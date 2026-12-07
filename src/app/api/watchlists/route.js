import { route, ok } from '@/lib/api-response';
import { parse, readJson, createWatchlistSchema } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await lib.listWatchlists(user.id));
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = parse(createWatchlistSchema, await readJson(req));
  return ok(await lib.createWatchlist(user.id, data), { status: 201 });
});
