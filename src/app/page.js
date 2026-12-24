import { Suspense } from 'react';
import Hero from '@/components/media/Hero';
import ServerRow from '@/components/home/ServerRow';
import RecommendedRow from '@/components/home/RecommendedRow';
import ContinueExploring from '@/components/home/ContinueExploring';
import GenreRail from '@/components/home/GenreRail';
import FreeFilmRow from '@/components/free/FreeFilmRow';
import { searchFreeFilms } from '@/lib/services/archive.service';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import { RowSkeleton, HeroSkeleton } from '@/components/ui/Skeletons';
import { SetupNotice, ErrorState } from '@/components/ui/States';
import * as tmdb from '@/lib/services/tmdb.service';
import { settle } from '@/lib/server-utils';

export const dynamic = 'force-dynamic';

async function HeroSection() {
  const [{ data: trending, error }, { data: genres }] = await Promise.all([
    settle(tmdb.getTrending({ mediaType: 'all', window: 'day' })),
    settle(tmdb.getAllGenres()),
  ]);
  if (error) {
    return (
      <div className="container-vault pt-28">
        <ErrorState title="We couldn't reach the movie catalog" message="Please refresh in a moment." />
      </div>
    );
  }
  const featured = trending.results.filter((r) => r.mediaType !== 'person' && r.backdropPath && r.overview).slice(0, 6);
  const genreMap = Object.fromEntries([...(genres?.movie || []), ...(genres?.tv || [])].map((g) => [g.id, g.name]));
  if (!featured.length) return <div className="h-24" />;
  return <Hero items={featured} genreMap={genreMap} />;
}

async function GenreSection() {
  const { data } = await settle(tmdb.getGenres('movie'));
  return <GenreRail genres={data || []} />;
}

async function FreeSection() {
  const { data } = await settle(searchFreeFilms({ sort: 'popular' }));
  if (!data?.results?.length) return null;
  return (
    <FreeFilmRow
      title="Free to Watch"
      eyebrow="Verified official sources"
      subtitle="Public-domain and creator-authorized features and shorts; external viewing links"
      films={data.results.slice(0, 18)}
      href="/free"
    />
  );
}

const row = (props) => (
  <Suspense fallback={<RowSkeleton />}>
    <ServerRow {...props} />
  </Suspense>
);

export default function HomePage() {
  if (!tmdb.isTmdbConfigured()) return <SetupNotice />;
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection />
      </Suspense>
      <div className="relative z-10 -mt-16 space-y-2 sm:-mt-24">
        {row({ title: 'Trending Now', load: () => tmdb.getTrending({ mediaType: 'all', window: 'week' }), href: '/trending', ranked: true, eyebrow: 'This week' })}
        {row({ title: 'Recently Released', load: () => tmdb.getMovieList('now_playing'), subtitle: 'Now playing in cinemas — check availability for your country' })}
        {row({ title: 'Series Airing Now', load: () => tmdb.getTvList('on_the_air'), href: '/tv', subtitle: 'Currently airing TV shows' })}
        <ErrorBoundary>
          <ContinueExploring />
        </ErrorBoundary>
        <Suspense fallback={<RowSkeleton />}>
          <FreeSection />
        </Suspense>
        {row({ title: 'Popular Movies', load: () => tmdb.getMovieList('popular'), href: '/movies?sort=popularity.desc' })}
        <ErrorBoundary>
          <RecommendedRow />
        </ErrorBoundary>
        {row({ title: 'Top Rated', load: () => tmdb.getMovieList('top_rated'), href: '/movies?sort=vote_average.desc' })}
        {row({ title: 'Upcoming Movies', load: () => tmdb.getUpcomingMovies(), subtitle: 'Coming in the next six months' })}
        {row({ title: 'Popular TV Shows', load: () => tmdb.getTvList('popular'), href: '/tv' })}
        <Suspense fallback={<RowSkeleton />}>
          <GenreSection />
        </Suspense>
        {row({ title: 'Top Rated Series', load: () => tmdb.getTvList('top_rated'), href: '/tv?sort=vote_average.desc' })}
      </div>
    </>
  );
}
