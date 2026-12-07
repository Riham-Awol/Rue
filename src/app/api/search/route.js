import { route, ok, paginationMeta } from '@/lib/api-response';
import { parse, searchSchema, searchParamsToObject } from '@/lib/validation';
import { searchCatalog } from '@/lib/services/movie-search.service';
import { getSessionUser } from '@/lib/session';
import { addSearch } from '@/lib/services/library.service';

// GET /api/search?q=&type=multi|movie|tv|person|director&page=&year=&save=1
export const GET = route(async (req) => {
  const sp = req.nextUrl.searchParams;
  const q = parse(searchSchema, searchParamsToObject(sp));
  const data = await searchCatalog(q);
  if (sp.get('save') === '1' && q.page === 1) {
    const user = await getSessionUser();
    if (user) await addSearch(user.id, q.q).catch(() => {});
  }
  return ok(data.results, { meta: { ...paginationMeta(data.page, data.totalPages, data.totalResults), query: q.q, type: q.type } });
});
