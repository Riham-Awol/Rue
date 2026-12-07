import { route, ok, paginationMeta } from '@/lib/api-response';
import { parse, pageSchema } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

// GET /api/history?page=  → watched titles + recent searches
export const GET = route(async (req) => {
  const user = await requireUser();
  const page = parse(pageSchema, req.nextUrl.searchParams.get('page') ?? undefined);
  const [watched, searches] = await Promise.all([lib.listWatched(user.id, { page }), lib.listSearches(user.id)]);
  return ok(
    { watched: watched.items, searches },
    { meta: paginationMeta(watched.page, watched.totalPages, watched.total) },
  );
});
