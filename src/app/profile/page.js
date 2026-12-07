import { redirect } from 'next/navigation';
import ProfileEditor from '@/components/library/ProfileEditor';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import * as tmdb from '@/lib/services/tmdb.service';
import { settle } from '@/lib/server-utils';

export const metadata = { title: 'Profile' };
export const dynamic = 'force-dynamic';

export default async function ProfilePage({ searchParams }) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?callbackUrl=/profile');
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      profile: true,
      preferences: true,
      _count: { select: { watchlistItems: true, favoriteMovies: true, favoriteTvShows: true, watched: true, ratings: true } },
    },
  });
  if (!user) redirect('/login');

  const { data: genres } = await settle(tmdb.getAllGenres());
  const profile = {
    email: user.email,
    createdAt: user.createdAt.toISOString(),
    displayName: user.profile?.displayName || user.email.split('@')[0],
    bio: user.profile?.bio || '',
    avatarUrl: user.profile?.avatarUrl || null,
    favoriteGenres: Array.isArray(user.preferences?.favoriteGenres) ? user.preferences.favoriteGenres : [],
    preferredLanguage: user.preferences?.preferredLanguage || 'en',
    preferredRegion: user.preferences?.preferredRegion || 'ET',
    stats: {
      watchlist: user._count.watchlistItems,
      favorites: user._count.favoriteMovies + user._count.favoriteTvShows,
      watched: user._count.watched,
      ratings: user._count.ratings,
    },
  };

  return (
    <div className="container-vault pt-24 sm:pt-28">
      <header className="mb-8">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">Profile & Settings</h1>
      </header>
      <ProfileEditor profile={profile} genres={genres || { movie: [], tv: [] }} welcome={Boolean((await searchParams).welcome)} />
    </div>
  );
}
