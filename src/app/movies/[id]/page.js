import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import FreeCopyBanner from '@/components/free/FreeCopyBanner';
import DetailHero from '@/components/detail/DetailHero';
import CastRail from '@/components/detail/CastRail';
import TrailerGallery from '@/components/detail/TrailerGallery';
import WhereToWatch from '@/components/detail/WhereToWatch';
import InfoList from '@/components/detail/InfoList';
import TrackView from '@/components/detail/TrackView';
import MediaRow from '@/components/media/MediaRow';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import { SetupNotice, ErrorState } from '@/components/ui/States';
import { getMovie, getTrailers } from '@/lib/services/catalog.service';
import { isTmdbConfigured } from '@/lib/services/tmdb.service';
import { resolveRegion } from '@/lib/region.server';
import { settle, isNotFound } from '@/lib/server-utils';
import { tmdbImage } from '@/lib/images';
import { formatMoney, formatRuntime } from '@/lib/utils';
import { tmdbIdSchema } from '@/lib/validation';

async function load(rawId) {
  const parsed = tmdbIdSchema.safeParse(rawId);
  if (!parsed.success) notFound();
  return settle(getMovie(parsed.data));
}

export async function generateMetadata({ params }) {
  if (!isTmdbConfigured()) return {};
  const { data } = await load((await params).id);
  if (!data) return { title: 'Movie' };
  return {
    title: `${data.title}${data.year ? ` (${data.year})` : ''}`,
    description: data.overview?.slice(0, 160),
    openGraph: { images: data.backdropPath ? [tmdbImage(data.backdropPath, 'w1280')] : [] },
  };
}

export default async function MoviePage({ params }) {
  if (!isTmdbConfigured()) return <SetupNotice />;
  const { data: movie, error } = await load((await params).id);
  if (error && isNotFound(error)) notFound();
  if (error) {
    return (
      <div className="container-vault pt-28">
        <ErrorState title="This movie couldn't be loaded" message="The movie service didn't respond. Please try again shortly." />
      </div>
    );
  }

  // Fallback to YouTube search only when TMDB has no trailers
  const trailers = movie.videos.length
    ? movie.videos
    : (await settle(getTrailers('movie', movie.id, { title: movie.title, year: movie.year, tmdbVideos: [] }))).data?.videos || [];
  const item = { ...movie, videos: trailers };
  const region = await resolveRegion();

  const people = (list) => list.map((p) => ({ id: p.id, name: p.name, href: `/person/${p.id}` }));

  return (
    <article>
      <TrackView
        item={{ id: movie.id, mediaType: 'movie', title: movie.title, posterPath: movie.posterPath, year: movie.year, rating: movie.rating, genreIds: movie.genreIds }}
      />
      <DetailHero item={item} meta={[formatRuntime(movie.runtime)].filter(Boolean)} />

      <div className="container-vault grid gap-12 py-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-12">
          <Suspense fallback={null}>
            <FreeCopyBanner title={movie.title} originalTitle={movie.originalTitle} year={movie.year} />
          </Suspense>
          <ErrorBoundary title="Where to watch failed to load">
            <WhereToWatch mediaType="movie" id={movie.id} title={movie.title} initialRegion={region} />
          </ErrorBoundary>
          <CastRail cast={movie.cast} />
          <TrailerGallery videos={trailers} title={movie.title} />
        </div>
        <aside className="card h-fit p-6">
          <InfoList
            rows={[
              { label: 'Director', value: people(movie.directors) },
              { label: 'Writers', value: people(movie.writers) },
              { label: 'Status', value: movie.status },
              { label: 'Original language', value: movie.spokenLanguages?.[0] },
              { label: 'Runtime', value: formatRuntime(movie.runtime) || movie.omdb?.runtime },
              { label: 'Budget', value: formatMoney(movie.budget) },
              { label: 'Revenue', value: formatMoney(movie.revenue) },
              { label: 'Box office (US)', value: movie.omdb?.boxOffice },
              { label: 'Production', value: movie.productionCompanies.map((c) => ({ id: c.id, name: c.name })) },
              { label: 'Countries', value: movie.productionCountries.join(', ') },
              { label: 'Collection', value: movie.collection?.name },
            ]}
          />
          {movie.homepage && (
            <a href={movie.homepage} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-6 w-full">
              Official website
            </a>
          )}
        </aside>
      </div>

      <div className="space-y-2">
        <MediaRow title="Recommended If You Liked This" items={movie.recommendations} />
        <MediaRow title="Similar Movies" items={movie.similar} />
      </div>
    </article>
  );
}
