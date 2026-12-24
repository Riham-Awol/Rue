import { notFound } from 'next/navigation';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import BackButton from '@/components/ui/BackButton';
import FreeFilmRow from '@/components/free/FreeFilmRow';
import { ErrorState } from '@/components/ui/States';
import { getFreeFilm, getRelatedFreeFilms, isValidArchiveId } from '@/lib/services/archive.service';
import { settle, isNotFound } from '@/lib/server-utils';
import { formatRuntime } from '@/lib/utils';

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isValidArchiveId(id)) return { title: 'Free movie' };
  const { data } = await settle(getFreeFilm(id));
  return data
    ? { title: `Watch ${data.title}${data.year ? ` (${data.year})` : ''} free`, description: data.overview?.slice(0, 160) }
    : { title: 'Free movie' };
}

export default async function FreeFilmPage({ params }) {
  const { id } = await params;
  if (!isValidArchiveId(id)) notFound();
  const { data: film, error } = await settle(getFreeFilm(id));
  if (error && isNotFound(error)) notFound();
  if (error) {
    return (
      <div className="container-vault pt-24">
        <BackButton fallback="/free" />
        <ErrorState className="mt-6" title="This film couldn't be loaded" message="The verified film record could not be loaded. Please try again shortly." />
      </div>
    );
  }
  const { data: related } = await settle(getRelatedFreeFilms(film));
  const facts = [film.year, film.runtime ? formatRuntime(film.runtime) : null, film.color, film.sound, film.language].filter(Boolean);

  return (
    <div className="pb-8">
      <section className="bg-black pb-6 pt-20 lg:pt-24">
        <div className="container-vault">
          <BackButton fallback="/free" />
          <div className="mx-auto mt-4 w-full max-w-[calc((100svh-11rem)*16/9)]">
            <div className="relative aspect-video overflow-hidden rounded-lg bg-vault-card shadow-2xl ring-1 ring-white/10">
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-sm text-vault-muted">Open the verified viewing edition on its official source.</p>
                <p className="text-xs text-vault-muted">{film.edition}</p>
          <a href={film.rightsEvidence} target="_blank" rel="noopener noreferrer" className="underline text-emerald-400">Rights evidence</a>
          <a href={film.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn-primary justify-center">Watch free on {film.providerName} <ExternalLink className="h-4 w-4" /></a>
                <p className="text-xs text-vault-muted">External playback; availability may depend on your location.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-vault mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <h1 className="font-display text-4xl leading-none tracking-wide sm:text-5xl">{film.title}</h1>
          {facts.length > 0 && <p className="mt-2 text-sm text-white/80">{facts.join(' · ')}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={film.license.url}
              target="_blank"
              rel="noopener noreferrer license"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> {film.license.label}
            </a>
            {film.genres.map((g) => (
              <span key={g} className="chip text-xs">
                {g}
              </span>
            ))}
          </div>
          {film.overview && <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-white/80 sm:text-base">{film.overview}</p>}
        </div>
        <aside className="h-fit space-y-4 rounded-2xl border border-white/10 bg-vault-surface/60 p-5 text-sm">
          {film.creator && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-vault-muted">Credited to</p>
              <p className="mt-0.5">{film.creator}</p>
            </div>
          )}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-vault-muted">Why it&apos;s free</p>
            <p className="mt-0.5 text-white/80">
              {film.rightsNote}
            </p>
          </div>
          <a href={film.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full justify-center">
            View original source <ExternalLink className="h-4 w-4" />
          </a>
        </aside>
      </section>

      {related?.length > 0 && (
        <div className="mt-8">
          <FreeFilmRow title="More free films" subtitle={film.genres[0] ? `More ${film.genres[0].toLowerCase()} in the verified catalog` : undefined} films={related} href="/free" />
        </div>
      )}
    </div>
  );
}
