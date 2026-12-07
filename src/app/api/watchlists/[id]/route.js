import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import * as lib from '@/lib/services/library.service';

export const DELETE = route(async (_req, { params }) => {
  const user = await requireUser();
  const id = parse(z.string().min(1).max(40), (await params).id);
  await lib.deleteWatchlist(user.id, id);
  return ok({ id, removed: true });
});
