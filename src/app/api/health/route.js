import { ok } from '@/lib/api-response';
import { config } from '@/lib/config';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  let database = 'ok';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = 'unavailable';
  }
  return ok({
    database,
    providers: {
      tmdb: config.tmdb.enabled,
      omdb: config.omdb.enabled,
      youtube: config.youtube.enabled,
      watchmode: config.watchmode.enabled,
    },
    defaultRegion: config.defaultRegion,
  });
}
