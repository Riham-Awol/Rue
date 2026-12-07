import Link from 'next/link';
import SafeImage from '@/components/ui/SafeImage';
import { SetupNotice, ErrorState } from '@/components/ui/States';
import * as tmdb from '@/lib/services/tmdb.service';
import { settle } from '@/lib/server-utils';
import { tmdbImage } from '@/lib/images';

export const metadata = { title: 'Genres' };

async function GenreGrid({ mediaType, genres }) {
  // Use the most popular title of each genre as its cover art
  const covers = await Promise.all(
    genres.map((g) => settle(tmdb.discover(mediaType, { genres: String(g.id), sort: 'popularity.desc', minVotes: 100 }))),
  );
  const base = mediaType === 'tv' ? '/tv' : '/movies';
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {genres.map((g, i) => {
        const cover = covers[i].data?.results.find((r) => r.backdropPath);
        return (
          <li key={g.id}>
            <Link href={`${base}?genres=${g.id}`} className="group relative block aspect-video overflow-hidden rounded-xl ring-1 ring-white/10 transition hover:ring-vault-accent">
              <SafeImage src={tmdbImage(cover?.backdropPath, 'w780')} alt="" sizes="(max-width: 640px) 50vw, 20vw" className="object-cover transition duration-500 group-hover:scale-110" />
              <span className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
              <span className="absolute bottom-3 left-4 text-lg font-bold drop-shadow">{g.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default async function GenresPage() {
  if (!tmdb.isTmdbConfigured()) return <SetupNotice />;
  const { data, error } = await settle(tmdb.getAllGenres());
  return (
    <div className="container-vault space-y-12 pt-24 sm:pt-28">
      <header>
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">Genres</h1>
        <p className="text-sm text-vault-muted">Pick a mood. Every collection is live from the catalog.</p>
      </header>
      {error && <ErrorState title="Genres are unavailable right now" />}
      {data && (
        <>
          <section>
            <h2 className="section-title mb-4">Movie Genres</h2>
            <GenreGrid mediaType="movie" genres={data.movie} />
          </section>
          <section>
            <h2 className="section-title mb-4">TV Genres</h2>
            <GenreGrid mediaType="tv" genres={data.tv} />
          </section>
        </>
      )}
    </div>
  );
}
