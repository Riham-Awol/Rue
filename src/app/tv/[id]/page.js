import Link from 'next/link';
import { notFound } from 'next/navigation';
import DetailHero from '@/components/detail/DetailHero';
import CastRail from '@/components/detail/CastRail';
import TrailerGallery from '@/components/detail/TrailerGallery';
import WhereToWatch from '@/components/detail/WhereToWatch';
import InfoList from '@/components/detail/InfoList';
import TrackView from '@/components/detail/TrackView';
import MediaRow from '@/components/media/MediaRow';
import SafeImage from '@/components/ui/SafeImage';
import RatingBadge from '@/components/media/RatingBadge';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import { SetupNotice, ErrorState } from '@/components/ui/States';
import { getTv, getTrailers } from '@/lib/services/catalog.service';
import { isTmdbConfigured } from '@/lib/services/tmdb.service';
import { resolveRegion } from '@/lib/region.server';
import { settle, isNotFound } from '@/lib/server-utils';
import { tmdbImage } from '@/lib/images';
import { formatDate } from '@/lib/utils';
import { tmdbIdSchema } from '@/lib/validation';

async function load(rawId) {
  const parsed = tmdbIdSchema.safeParse(rawId);
  if (!parsed.success) notFound();
  return settle(getTv(parsed.data));
}

export async function generateMetadata({ params }) {
  if (!isTmdbConfigured()) return {};
  const { data } = await load((await params).id);
  if (!data) return { title: 'TV Show' };
  return {
    title: `${data.title}${data.year ? ` (${data.year})` : ''}`,
    description: data.overview?.slice(0, 160),
    openGraph: { images: data.backdropPath ? [tmdbImage(data.backdropPath, 'w1280')] : [] },
  };
}

export default async function TvPage({ params }) {
  if (!isTmdbConfigured()) return <SetupNotice />;
  const { data: show, error } = await load((await params).id);
  if (error && isNotFound(error)) notFound();
  if (error) {
    return (
      <div className="container-vault pt-28">
        <ErrorState title="This show couldn't be loaded" message="The movie service didn't respond. Please try again shortly." />
      </div>
    );
  }
  const trailers = show.videos.length
    ? show.videos
    : (await settle(getTrailers('tv', show.id, { title: show.title, year: show.year, tmdbVideos: [] }))).data?.videos || [];
  const item = { ...show, videos: trailers };
  const region = await resolveRegion();

  const meta = [
    show.numberOfSeasons && `${show.numberOfSeasons} season${show.numberOfSeasons > 1 ? 's' : ''}`,
    show.numberOfEpisodes && `${show.numberOfEpisodes} episodes`,
    show.episodeRuntime && `~${show.episodeRuntime}m / ep`,
  ].filter(Boolean);

  return (
    <article>
      <TrackView item={{ id: show.id, mediaType: 'tv', title: show.title, posterPath: show.posterPath, year: show.year, rating: show.rating, genreIds: show.genreIds }} />
      <DetailHero item={item} meta={meta} />

      <div className="container-vault grid gap-12 py-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="seasons-heading">
            <h2 id="seasons-heading" className="section-title mb-4">
              Seasons
            </h2>
            {show.nextEpisode && (
              <p className="mb-4 rounded-lg bg-vault-gold/10 px-4 py-2 text-sm text-vault-gold">
                Next episode: S{show.nextEpisode.seasonNumber}·E{show.nextEpisode.episodeNumber} “{show.nextEpisode.name}” —{' '}
                {formatDate(show.nextEpisode.airDate)}
              </p>
            )}
            <ul className="grid gap-3 sm:grid-cols-2">
              {show.seasons.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/tv/${show.id}/season/${s.seasonNumber}`}
                    className="group flex gap-4 rounded-xl border border-white/5 bg-vault-card p-3 transition hover:border-vault-accent/50"
                  >
                    <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-md">
                      <SafeImage src={tmdbImage(s.posterPath || show.posterPath, 'w185')} alt="" sizes="80px" className="object-cover" />
                    </div>
                    <div className="min-w-0 py-1">
                      <p className="font-semibold group-hover:text-white">{s.name}</p>
                      <p className="text-xs text-vault-muted">
                        {[s.airDate?.slice(0, 4), `${s.episodeCount} episodes`].filter(Boolean).join(' · ')}
                      </p>
                      <RatingBadge value={s.rating} className="mt-1" />
                      {s.overview && <p className="mt-1 line-clamp-2 text-xs text-white/70">{s.overview}</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <ErrorBoundary title="Where to watch failed to load">
            <WhereToWatch mediaType="tv" id={show.id} title={show.title} initialRegion={region} />
          </ErrorBoundary>
          <CastRail cast={show.cast} />
          <TrailerGallery videos={trailers} title={show.title} />
        </div>
        <aside className="card h-fit p-6">
          <InfoList
            rows={[
              { label: 'Created by', value: show.createdBy.map((p) => ({ id: p.id, name: p.name, href: `/person/${p.id}` })) },
              { label: 'Status', value: show.status },
              { label: 'Type', value: show.type },
              { label: 'First aired', value: formatDate(show.releaseDate) },
              { label: 'Last aired', value: formatDate(show.lastAirDate) },
              { label: 'Networks', value: show.networks.map((n) => ({ id: n.id, name: n.name })) },
              { label: 'Production', value: show.productionCompanies.map((c) => ({ id: c.id, name: c.name })) },
              { label: 'Languages', value: show.spokenLanguages.join(', ') },
            ]}
          />
          {show.homepage && (
            <a href={show.homepage} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-6 w-full">
              Official website
            </a>
          )}
        </aside>
      </div>

      <div className="space-y-2">
        <MediaRow title="Recommended Shows" items={show.recommendations} />
        <MediaRow title="Similar Shows" items={show.similar} />
      </div>
    </article>
  );
}
