import { route, ok } from '@/lib/api-response';
import { getSessionUser } from '@/lib/session';
import { getLibraryIndex, listWatchlists } from '@/lib/services/library.service';

// Compact index of the signed-in user's library, used to render button states.
export const GET = route(async () => {
  const user = await getSessionUser();
  if (!user) return ok(null);
  const [index, watchlists] = await Promise.all([getLibraryIndex(user.id), listWatchlists(user.id)]);
  return ok({ ...index, watchlists: watchlists.map((w) => ({ id: w.id, name: w.name, isDefault: w.isDefault, itemCount: w.itemCount })) });
});
