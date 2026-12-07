import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse } from '@/lib/validation';
import { getSessionUser } from '@/lib/session';
import { getPersonalizedRecommendations } from '@/lib/services/recommendation.service';
import * as tmdb from '@/lib/services/tmdb.service';

// Personalized for signed-in users; trending for guests.
export const GET = route(async (req) => {
  const limit = parse(z.coerce.number().int().min(1).max(40).default(20), req.nextUrl.searchParams.get('limit') ?? undefined);
  const user = await getSessionUser();
  if (user) {
    const { strategy, items } = await getPersonalizedRecommendations(user.id, { limit });
    return ok(items, { meta: { strategy } });
  }
  const trending = await tmdb.getTrending({ mediaType: 'all', window: 'week' });
  const items = trending.results.filter((r) => r.mediaType !== 'person').slice(0, limit).map((r) => ({ ...r, reason: 'Trending this week' }));
  return ok(items, { meta: { strategy: 'trending' } });
});
