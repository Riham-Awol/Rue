import Link from 'next/link';
import { Search, ShieldCheck } from 'lucide-react';
import FreeFilmGrid from '@/components/free/FreeFilmGrid';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { searchFreeFilms, FREE_GENRES, FREE_SORTS } from '@/lib/services/archive.service';
import { settle } from '@/lib/server-utils';
import { cn } from '@/lib/utils';

export const metadata = {
  title: 'Free Movies',
  description: 'Watch public-domain and Creative Commons feature films for free, streamed legally from the Internet Archive.',
};

const SORT_LABELS = { popular: 'Most watched', newest: 'Newest', oldest: 'Oldest', title: 'A–Z' };

export default async function FreeMoviesPage({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 80) : '';
  const genre = FREE_GENRES.some((g) => g.slug === sp.genre) ? sp.genre : '';
  const sort = sp.sort in FREE_SORTS ? sp.sort : 'popular';
  const { data, error } = await settle(searchFreeFilms({ q, genre, sort }));

  const href = (patch) => {
    const params = Object.fromEntries(Object.entries({ q, genre, sort, ...patch }).filter(([, v]) => v && v !== 'popular'));
    const qs = new URLSearchParams(params).toString();
    return qs ? `/free?${qs}` : '/free';
  };

  return (
    <div className="container-vault pt-24 sm:pt-28">
      <header className="mb-6">
        <p className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" /> 100% free &amp; legal
        </p>
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">Free Movies</h1>
        <p className="mt-1 max-w-2xl text-sm text-vault-muted">
          Full-length classic and independent films that are in the public domain or released under a Creative Commons licence. They
          play right here through the Internet Archive&apos;s player.
        </p>
      </header>

      <div className="mb-6 space-y-4">
        <form action="/free" method="get" role="search" className="flex max-w-xl gap-2">
          {genre && <input type="hidden" name="genre" value={genre} />}
          {sort !== 'popular' && <input type="hidden" name="sort" value={sort} />}
          <label className="relative flex-1">
            <span className="sr-only">Search free movies</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-vault-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search free movies, e.g. Chaplin, noir, zombies"
              className="w-full rounded-full border border-white/10 bg-black/40 py-2.5 pl-9 pr-4 text-sm placeholder:text-vault-muted focus:border-vault-accent focus:outline-none"
            />
          </label>
          <button type="submit" className="btn-primary px-5">
            Search
          </button>
        </form>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={href({ genre: '' })} className={cn('chip shrink-0', !genre && 'chip-active')} aria-current={!genre}>
            All
          </Link>
          {FREE_GENRES.map((g) => (
            <Link key={g.slug} href={href({ genre: g.slug })} className={cn('chip shrink-0', genre === g.slug && 'chip-active')} aria-current={genre === g.slug}>
              {g.label}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-vault-muted">Sort:</span>
          {Object.entries(SORT_LABELS).map(([v, l]) => (
            <Link key={v} href={href({ sort: v })} className={cn('chip', sort === v && 'chip-active')} aria-current={sort === v}>
              {l}
            </Link>
          ))}
        </div>
      </div>

      {error && <ErrorState title="Free movies are unavailable right now" message="The Internet Archive didn't respond. Please try again in a moment." />}
      {data && !data.results.length && (
        <EmptyState title="No free films found" description={q ? `Nothing in the free collection matches “${q}”.` : 'Try another genre.'} action={<Link href="/free" className="btn-secondary">Clear filters</Link>} />
      )}
      {data && data.results.length > 0 && (
        <>
          <p className="mb-4 text-xs text-vault-muted">{data.totalResults.toLocaleString('en-US')} films</p>
          <FreeFilmGrid key={`${q}-${genre}-${sort}`} initial={data} params={{ q, genre, sort }} />
        </>
      )}
      <p className="pb-6 text-[11px] text-vault-muted">
        Films and licence information come from the{' '}
        <a href="https://archive.org/details/feature_films" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
          Internet Archive Feature Films collection
        </a>
        . CineVault only lists items that carry a public-domain or Creative Commons licence and does not host any video.
      </p>
    </div>
  );
}
