import Link from 'next/link';
import InfiniteResults from '@/components/discover/InfiniteResults';
import { SetupNotice, ErrorState } from '@/components/ui/States';
import * as tmdb from '@/lib/services/tmdb.service';
import { settle } from '@/lib/server-utils';
import { cn } from '@/lib/utils';
import { Flame } from 'lucide-react';

export const metadata = { title: 'Trending' };

const TYPES = [
  ['all', 'All'],
  ['movie', 'Movies'],
  ['tv', 'TV Shows'],
];
const WINDOWS = [
  ['day', 'Today'],
  ['week', 'This week'],
];

export default async function TrendingPage({ searchParams }) {
  if (!tmdb.isTmdbConfigured()) return <SetupNotice />;
  const sp = await searchParams;
  const mediaType = ['all', 'movie', 'tv'].includes(sp.type) ? sp.type : 'all';
  const window = sp.window === 'day' ? 'day' : 'week';
  const { data, error } = await settle(tmdb.getTrending({ mediaType, window }));
  const initial = data && { ...data, results: data.results.filter((r) => r.mediaType !== 'person') };

  const href = (patch) => `/trending?${new URLSearchParams({ type: mediaType, window, ...patch })}`;

  return (
    <div className="container-vault pt-24 sm:pt-28">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 font-display text-5xl tracking-wide sm:text-6xl">
            <Flame className="h-10 w-10 text-vault-accent" /> Trending
          </h1>
          <p className="text-sm text-vault-muted">What the world is watching right now.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {TYPES.map(([v, l]) => (
            <Link key={v} href={href({ type: v })} className={cn('chip', mediaType === v && 'chip-active')} aria-current={mediaType === v}>
              {l}
            </Link>
          ))}
          <span className="mx-1 w-px bg-white/10" />
          {WINDOWS.map(([v, l]) => (
            <Link key={v} href={href({ window: v })} className={cn('chip', window === v && 'chip-active')} aria-current={window === v}>
              {l}
            </Link>
          ))}
        </div>
      </header>
      {error && <ErrorState title="Trending titles are unavailable right now" />}
      {initial && <InfiniteResults key={`${mediaType}-${window}`} initial={initial} endpoint="/api/trending" params={{ mediaType, window }} />}
    </div>
  );
}
