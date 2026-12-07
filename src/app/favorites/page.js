import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Heart } from 'lucide-react';
import MediaGrid from '@/components/media/MediaGrid';
import { EmptyState } from '@/components/ui/States';
import { auth } from '@/auth';
import { listFavorites } from '@/lib/services/library.service';

export const metadata = { title: 'Favorites' };
export const dynamic = 'force-dynamic';

const toCard = (f) => ({ id: f.tmdbId, mediaType: f.mediaType, title: f.title, posterPath: f.posterPath, year: f.releaseYear, genreIds: f.genreIds });

export default async function FavoritesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?callbackUrl=/favorites');
  const { movies, tv } = await listFavorites(session.user.id);
  return (
    <div className="container-vault space-y-12 pt-24 sm:pt-28">
      <header>
        <h1 className="flex items-center gap-3 font-display text-5xl tracking-wide sm:text-6xl">
          <Heart className="h-9 w-9 fill-vault-accent text-vault-accent" /> Favorites
        </h1>
        <p className="text-sm text-vault-muted">The titles you love. They shape your recommendations.</p>
      </header>
      {!movies.length && !tv.length && (
        <EmptyState
          icon={Heart}
          title="No favorites yet"
          description="Tap the heart on any movie or show to add it here."
          action={
            <Link href="/movies" className="btn-primary">
              Discover movies
            </Link>
          }
        />
      )}
      {movies.length > 0 && (
        <section>
          <h2 className="section-title mb-4">Favorite Movies · {movies.length}</h2>
          <MediaGrid items={movies.map(toCard)} />
        </section>
      )}
      {tv.length > 0 && (
        <section>
          <h2 className="section-title mb-4">Favorite TV Shows · {tv.length}</h2>
          <MediaGrid items={tv.map(toCard)} />
        </section>
      )}
    </div>
  );
}
