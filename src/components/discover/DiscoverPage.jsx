import { Suspense } from 'react';
import DiscoverFilters from './DiscoverFilters';
import InfiniteResults from './InfiniteResults';
import { EmptyState, ErrorState, SetupNotice } from '@/components/ui/States';
import * as tmdb from '@/lib/services/tmdb.service';
import { discoverSchema, MOVIE_SORTS, TV_SORTS } from '@/lib/validation';
import { settle } from '@/lib/server-utils';
import { SearchX } from 'lucide-react';

/** Shared server component behind /movies and /tv. */
export default async function DiscoverPage({ mediaType, searchParams, title, description }) {
  if (!tmdb.isTmdbConfigured()) return <SetupNotice />;
  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const parsed = discoverSchema.safeParse({ ...raw, mediaType, page: 1 });
  const filters = parsed.success ? parsed.data : { mediaType, page: 1 };
  const sorts = mediaType === 'tv' ? TV_SORTS : MOVIE_SORTS;
  if (filters.sort && !sorts.includes(filters.sort)) delete filters.sort;

  const [{ data: genres }, { data: languages }, { data: results, error }] = await Promise.all([
    settle(tmdb.getGenres(mediaType)),
    settle(tmdb.getLanguages()),
    settle(tmdb.discover(mediaType, filters)),
  ]);

  const params = Object.fromEntries(
    Object.entries(filters).filter(([k, v]) => k !== 'page' && k !== 'mediaType' && v !== undefined && v !== ''),
  );
  const genreNames = (filters.genres || '')
    .split(',')
    .map((id) => genres?.find((g) => String(g.id) === id)?.name)
    .filter(Boolean);

  return (
    <div className="container-vault pt-24 sm:pt-28">
      <header className="mb-6">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">{genreNames.length ? genreNames.join(' + ') : title}</h1>
        <p className="mt-1 text-sm text-vault-muted">
          {description}
          {results && ` · ${results.totalResults.toLocaleString()} titles`}
        </p>
      </header>
      <Suspense>
        <DiscoverFilters mediaType={mediaType} genres={genres || []} languages={languages || []} />
      </Suspense>
      <div className="mt-8">
        {error && <ErrorState title="Couldn't load titles" message="The movie service didn't respond. Please try again." />}
        {results && !results.results.length && (
          <EmptyState icon={SearchX} title="No titles match these filters" description="Try removing a filter or widening the date range." />
        )}
        {results?.results.length > 0 && (
          <InfiniteResults key={JSON.stringify(params)} initial={results} endpoint={`/api/${mediaType === 'tv' ? 'tv' : 'movies'}/discover`} params={params} />
        )}
      </div>
    </div>
  );
}
