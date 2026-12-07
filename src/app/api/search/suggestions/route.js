import { z } from 'zod';
import { route, ok } from '@/lib/api-response';
import { parse } from '@/lib/validation';
import { getSuggestions } from '@/lib/services/movie-search.service';
import { TTL } from '@/lib/cache';

const schema = z.string().trim().min(1).max(120);

export const GET = route(async (req) => {
  const q = parse(schema, req.nextUrl.searchParams.get('q') ?? '');
  return ok(await getSuggestions(q), { cacheSeconds: TTL.short });
});
