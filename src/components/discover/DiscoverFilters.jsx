'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Loader2, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const SORTS = {
  movie: [
    ['popularity.desc', 'Most popular'],
    ['vote_average.desc', 'Highest rated'],
    ['primary_release_date.desc', 'Latest release'],
    ['primary_release_date.asc', 'Oldest release'],
    ['title.asc', 'Title A–Z'],
    ['title.desc', 'Title Z–A'],
    ['revenue.desc', 'Box office'],
  ],
  tv: [
    ['popularity.desc', 'Most popular'],
    ['vote_average.desc', 'Highest rated'],
    ['first_air_date.desc', 'Latest premiere'],
    ['first_air_date.asc', 'Oldest premiere'],
    ['name.asc', 'Title A–Z'],
    ['name.desc', 'Title Z–A'],
  ],
};

const RATINGS = [['', 'Any rating'], ['5', '5+'], ['6', '6+'], ['7', '7+'], ['8', '8+'], ['9', '9+']];
const VOTES = [['', 'Any popularity'], ['50', '50+ votes'], ['500', '500+ votes'], ['2000', '2,000+ votes'], ['10000', '10,000+ votes']];

export default function DiscoverFilters({ mediaType, genres, languages }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const selectedGenres = (sp.get('genres') || '').split(',').filter(Boolean);
  const currentYear = new Date().getFullYear();

  const update = (patch) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === '' || v === null || v === undefined) next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  const toggleGenre = (id) => {
    const s = new Set(selectedGenres);
    s.has(String(id)) ? s.delete(String(id)) : s.add(String(id));
    update({ genres: [...s].join(',') });
  };

  const activeCount = ['genres', 'year', 'minRating', 'minVotes', 'language', 'releaseFrom', 'releaseTo'].filter((k) => sp.get(k)).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setOpen((o) => !o)} className="btn-secondary" aria-expanded={open} aria-controls="filter-panel">
          <SlidersHorizontal className="h-4 w-4" /> Filters {activeCount > 0 && <span className="rounded-full bg-vault-accent px-1.5 text-xs">{activeCount}</span>}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-vault-muted">Sort</span>
          <select className="input w-auto py-2" value={sp.get('sort') || 'popularity.desc'} onChange={(e) => update({ sort: e.target.value })}>
            {SORTS[mediaType].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        {activeCount > 0 && (
          <button type="button" className="btn-ghost" onClick={() => startTransition(() => router.push(pathname))}>
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        )}
        {pending && <Loader2 className="h-5 w-5 animate-spin text-vault-accent" aria-label="Updating results" />}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label="Genres">
        {genres.map((g) => {
          const active = selectedGenres.includes(String(g.id));
          return (
            <button key={g.id} type="button" aria-pressed={active} onClick={() => toggleGenre(g.id)} className={cn('chip shrink-0', active && 'chip-active')}>
              {g.name}
              {active && <X className="h-3 w-3" />}
            </button>
          );
        })}
      </div>

      {open && (
        <div id="filter-panel" className="card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <label>
            <span className="label">Release year</span>
            <select className="input" value={sp.get('year') || ''} onChange={(e) => update({ year: e.target.value })}>
              <option value="">Any year</option>
              {Array.from({ length: currentYear + 2 - 1920 }, (_, i) => currentYear + 1 - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Minimum rating</span>
            <select className="input" value={sp.get('minRating') || ''} onChange={(e) => update({ minRating: e.target.value })}>
              {RATINGS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Popularity</span>
            <select className="input" value={sp.get('minVotes') || ''} onChange={(e) => update({ minVotes: e.target.value })}>
              {VOTES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Language</span>
            <select className="input" value={sp.get('language') || ''} onChange={(e) => update({ language: e.target.value })}>
              <option value="">Any language</option>
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Released from</span>
            <input type="date" className="input" value={sp.get('releaseFrom') || ''} onChange={(e) => update({ releaseFrom: e.target.value })} />
          </label>
          <label>
            <span className="label">Released until</span>
            <input type="date" className="input" value={sp.get('releaseTo') || ''} onChange={(e) => update({ releaseTo: e.target.value })} />
          </label>
        </div>
      )}
    </div>
  );
}
