import { route, ok } from '@/lib/api-response';
import * as tmdb from '@/lib/services/tmdb.service';
import { TTL } from '@/lib/cache';

export const GET = route(async () => ok(await tmdb.getAllGenres(), { cacheSeconds: TTL.long }));
