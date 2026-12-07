import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import RatingBadge from '@/components/media/RatingBadge';
import { SetupNotice, ErrorState, EmptyState } from '@/components/ui/States';
import * as tmdb from '@/lib/services/tmdb.service';
import { settle, isNotFound } from '@/lib/server-utils';
import { tmdbImage } from '@/lib/images';
import { formatDate, formatRuntime } from '@/lib/utils';

export async function generateMetadata({ params }) {
  const { id, season } = await params;
  return { title: `Season ${season}`, alternates: { canonical: `/tv/${id}/season/${season}` } };
}

export default async function SeasonPage({ params }) {
  if (!tmdb.isTmdbConfigured()) return <SetupNotice />;
  const { id, season } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(season)) notFound();

  const [{ data: show, error: showErr }, { data, error }] = await Promise.all([
    settle(tmdb.getTvDetails(Number(id))),
    settle(tmdb.getTvSeason(Number(id), Number(season))),
  ]);
  if ((error && isNotFound(error)) || (showErr && isNotFound(showErr))) notFound();
  if (error || showErr) {
    return (
      <div className="container-vault pt-28">
        <ErrorState title="Season couldn't be loaded" message="Please try again shortly." />
      </div>
    );
  }

  const idx = show.seasons.findIndex((s) => s.seasonNumber === data.seasonNumber);
  const prev = show.seasons[idx - 1];
  const next = show.seasons[idx + 1];

  return (
    <div className="container-vault pt-24 sm:pt-28">
      <Link href={`/tv/${id}`} className="inline-flex items-center gap-1 text-sm text-vault-muted hover:text-white">
        <ChevronLeft className="h-4 w-4" /> {show.title}
      </Link>
      <header className="mt-4 flex flex-col gap-6 sm:flex-row">
        <div className="relative aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10">
          <SafeImage src={tmdbImage(data.posterPath || show.posterPath, 'w342')} alt={`${data.name} poster`} sizes="144px" className="object-cover" />
        </div>
        <div>
          <h1 className="font-display text-5xl tracking-wide">{data.name}</h1>
          <p className="mt-1 text-sm text-vault-muted">
            {[formatDate(data.airDate), `${data.episodes.length} episodes`].filter(Boolean).join(' · ')}
          </p>
          {data.overview && <p className="mt-3 max-w-3xl text-white/80">{data.overview}</p>}
          <div className="mt-4 flex gap-2">
            {prev && (
              <Link href={`/tv/${id}/season/${prev.seasonNumber}`} className="btn-secondary">
                ← {prev.name}
              </Link>
            )}
            {next && (
              <Link href={`/tv/${id}/season/${next.seasonNumber}`} className="btn-secondary">
                {next.name} →
              </Link>
            )}
          </div>
        </div>
      </header>

      <section className="mt-10" aria-label="Episodes">
        {!data.episodes.length ? (
          <EmptyState title="No episodes listed yet" />
        ) : (
          <ol className="space-y-3">
            {data.episodes.map((e) => (
              <li key={e.id} className="flex flex-col gap-4 rounded-xl border border-white/5 bg-vault-card p-3 sm:flex-row">
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg sm:w-56">
                  <SafeImage src={tmdbImage(e.stillPath, 'w300')} alt="" sizes="224px" className="object-cover" />
                  <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs font-semibold">E{e.episodeNumber}</span>
                </div>
                <div className="min-w-0 flex-1 py-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-semibold">
                      {e.episodeNumber}. {e.name}
                    </h2>
                    <RatingBadge value={e.voteCount ? e.rating : null} />
                  </div>
                  <p className="text-xs text-vault-muted">{[formatDate(e.airDate), formatRuntime(e.runtime)].filter(Boolean).join(' · ')}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-white/75">{e.overview || 'No synopsis yet.'}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-6 text-xs text-vault-muted">
          Looking to watch? See{' '}
          <Link href={`/tv/${id}#where-to-watch`} className="text-white underline-offset-2 hover:underline">
            official viewing options
          </Link>{' '}
          for this show in your region.
        </p>
      </section>
    </div>
  );
}
