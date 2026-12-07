import { route, ok } from '@/lib/api-response';
import { parse, readJson, profileUpdateSchema } from '@/lib/validation';
import { requireUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { invalidateRecommendations } from '@/lib/services/recommendation.service';

async function loadProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      preferences: true,
      _count: { select: { watchlistItems: true, favoriteMovies: true, favoriteTvShows: true, watched: true, ratings: true } },
    },
  });
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
    displayName: user.profile?.displayName || user.email.split('@')[0],
    bio: user.profile?.bio || '',
    avatarUrl: user.profile?.avatarUrl || null,
    favoriteGenres: Array.isArray(user.preferences?.favoriteGenres) ? user.preferences.favoriteGenres : [],
    preferredLanguage: user.preferences?.preferredLanguage || 'en',
    preferredRegion: user.preferences?.preferredRegion || 'ET',
    includeAdult: user.preferences?.includeAdult || false,
    stats: {
      watchlist: user._count.watchlistItems,
      favorites: user._count.favoriteMovies + user._count.favoriteTvShows,
      watched: user._count.watched,
      ratings: user._count.ratings,
    },
  };
}

export const GET = route(async () => {
  const user = await requireUser();
  return ok(await loadProfile(user.id));
});

export const PATCH = route(async (req) => {
  const user = await requireUser();
  const d = parse(profileUpdateSchema, await readJson(req));

  const profileData = {};
  if (d.displayName !== undefined) profileData.displayName = d.displayName;
  if (d.bio !== undefined) profileData.bio = d.bio;
  if (d.avatarUrl !== undefined) profileData.avatarUrl = d.avatarUrl;

  const prefData = {};
  if (d.favoriteGenres !== undefined) prefData.favoriteGenres = [...new Set(d.favoriteGenres)];
  if (d.preferredLanguage !== undefined) prefData.preferredLanguage = d.preferredLanguage;
  if (d.preferredRegion !== undefined) prefData.preferredRegion = d.preferredRegion;
  if (d.includeAdult !== undefined) prefData.includeAdult = d.includeAdult;

  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { email: true } });
  await prisma.$transaction([
    prisma.userProfile.upsert({
      where: { userId: user.id },
      update: profileData,
      create: { userId: user.id, displayName: profileData.displayName || current.email.split('@')[0], ...profileData },
    }),
    prisma.userPreference.upsert({
      where: { userId: user.id },
      update: prefData,
      create: { userId: user.id, favoriteGenres: [], ...prefData },
    }),
  ]);
  invalidateRecommendations(user.id);
  return ok(await loadProfile(user.id));
});
