'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Eye, Search, Star, Trash2 } from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import { EmptyState } from '@/components/ui/States';
import { tmdbImage } from '@/lib/images';
import { api, cn } from '@/lib/utils';
import { toast } from '@/stores/toast';
import { useLibrary } from '@/stores/library';

export default function HistoryView({ watched: initialWatched, searches: initialSearches, ratings }) {
  const [tab, setTab] = useState('watched');
  const [watched, setWatched] = useState(initialWatched);
  const [searches, setSearches] = useState(initialSearches);
  const reload = useLibrary((s) => s.load);

  const unwatch = async (w) => {
    try {
      await api(`/api/history/watched?mediaType=${w.mediaType}&tmdbId=${w.tmdbId}`, { method: 'DELETE' });
      setWatched((list) => list.filter((x) => x.id !== w.id));
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const clearSearches = async () => {
    await api('/api/history/searches', { method: 'DELETE' });
    setSearches([]);
    toast.info('Search history cleared');
  };

  const TABS = [
    ['watched', `Watched · ${watched.length}`, Eye],
    ['ratings', `Ratings · ${ratings.length}`, Star],
    ['searches', `Searches · ${searches.length}`, Search],
  ];

  const row = (x, right) => (
    <li key={x.id} className="flex items-center gap-4 rounded-xl border border-white/5 bg-vault-card p-3">
      <Link href={`/${x.mediaType === 'tv' ? 'tv' : 'movies'}/${x.tmdbId}`} className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded">
        <SafeImage src={tmdbImage(x.posterPath, 'w185')} alt={x.title} sizes="56px" className="object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/${x.mediaType === 'tv' ? 'tv' : 'movies'}/${x.tmdbId}`} className="line-clamp-1 font-medium hover:text-vault-accent">
          {x.title}
        </Link>
        <p className="text-xs text-vault-muted">{x.mediaType === 'tv' ? 'TV Series' : 'Movie'}</p>
      </div>
      {right}
    </li>
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2" role="tablist">
        {TABS.map(([v, l, Icon]) => (
          <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={cn('chip', tab === v && 'chip-active')}>
            <Icon className="h-3.5 w-3.5" /> {l}
          </button>
        ))}
      </div>

      {tab === 'watched' &&
        (watched.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {watched.map((w) =>
              row(
                w,
                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-vault-muted sm:inline">{new Date(w.watchedAt).toLocaleDateString()}</span>
                  <button type="button" onClick={() => unwatch(w)} className="text-vault-muted hover:text-vault-accent" aria-label={`Remove ${w.title} from history`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>,
              ),
            )}
          </ul>
        ) : (
          <EmptyState icon={Eye} title="No watched titles yet" description="Mark titles as watched to build your viewing history." />
        ))}

      {tab === 'ratings' &&
        (ratings.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {ratings.map((r) =>
              row(
                r,
                <span className="flex items-center gap-1 font-semibold text-vault-gold">
                  <Star className="h-4 w-4 fill-vault-gold" /> {r.rating}/10
                </span>,
              ),
            )}
          </ul>
        ) : (
          <EmptyState icon={Star} title="No ratings yet" description="Rate titles from their detail page to improve recommendations." />
        ))}

      {tab === 'searches' &&
        (searches.length ? (
          <div>
            <button type="button" onClick={clearSearches} className="btn-ghost mb-3 text-xs">
              <Trash2 className="h-4 w-4" /> Clear search history
            </button>
            <ul className="divide-y divide-white/5 rounded-xl border border-white/5 bg-vault-card">
              {searches.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <Link href={`/search?q=${encodeURIComponent(s.query)}`} className="flex items-center gap-3 hover:text-vault-accent">
                    <Search className="h-4 w-4 text-vault-muted" /> {s.query}
                  </Link>
                  <span className="text-xs text-vault-muted">{new Date(s.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <EmptyState icon={Search} title="No searches saved" />
        ))}
    </div>
  );
}
