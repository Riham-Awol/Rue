import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse, readJson } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await lib.listSearches(user.id));
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const { query } = parse(z.object({ query: z.string().trim().min(1).max(120) }), await readJson(req));
  await lib.addSearch(user.id, query);
  return ok({ saved: true }, { status: 201 });
});

export const DELETE = route(async () => {
  const user = await requireUser();
  await lib.clearSearches(user.id);
  return ok({ cleared: true });
});
