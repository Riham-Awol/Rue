import { notFound } from 'next/navigation';
import SafeImage from '@/components/ui/SafeImage';
import BackButton from '@/components/ui/BackButton';
import MediaGrid from '@/components/media/MediaGrid';
import { SetupNotice, ErrorState } from '@/components/ui/States';
import * as tmdb from '@/lib/services/tmdb.service';
import { settle, isNotFound } from '@/lib/server-utils';
import { tmdbImage } from '@/lib/images';
import { formatDate } from '@/lib/utils';

async function load(id) {
  if (!/^\d+$/.test(id)) notFound();
  return settle(tmdb.getPerson(Number(id)));
}

export async function generateMetadata({ params }) {
  if (!tmdb.isTmdbConfigured()) return {};
  const { data } = await load((await params).id);
  return { title: data?.name || 'Person', description: data?.biography?.slice(0, 160) };
}

export default async function PersonPage({ params }) {
  if (!tmdb.isTmdbConfigured()) return <SetupNotice />;
  const { data: p, error } = await load((await params).id);
  if (error && isNotFound(error)) notFound();
  if (error) {
    return (
      <div className="container-vault pt-28">
        <ErrorState title="This person couldn't be loaded" />
      </div>
    );
  }
  return (
    <div className="container-vault pt-20 lg:pt-24">
      <BackButton />
      <header className="mt-6 flex flex-col gap-8 md:flex-row">
        <div className="relative mx-auto aspect-[2/3] w-48 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10 md:mx-0 md:w-60">
          <SafeImage src={tmdbImage(p.profilePath, 'h632')} alt={p.name} fallback="person" priority sizes="240px" className="object-cover" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-vault-gold">{p.knownForDepartment}</p>
          <h1 className="font-display text-5xl tracking-wide sm:text-6xl">{p.name}</h1>
          <p className="mt-2 text-sm text-vault-muted">
            {[p.birthday && `Born ${formatDate(p.birthday)}`, p.placeOfBirth, p.deathday && `Died ${formatDate(p.deathday)}`].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-white/80">{p.biography || 'No biography available.'}</p>
          {p.imdbId && (
            <a href={`https://www.imdb.com/name/${p.imdbId}/`} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-5">
              View on IMDb
            </a>
          )}
        </div>
      </header>
      <section className="mt-12">
        <h2 className="section-title mb-5">Known For</h2>
        <MediaGrid items={p.credits} renderSubtitle={(c) => [c.year, c.role].filter(Boolean).join(' · ')} />
      </section>
    </div>
  );
}
