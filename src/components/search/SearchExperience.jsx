'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Clock, Loader2, Search, SearchX, X } from 'lucide-react';
import MediaGrid from '@/components/media/MediaGrid';
import { GridSkeleton } from '@/components/ui/Skeletons';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useDebounce } from './useDebounce';
import { useSearchHistory } from '@/stores/local';
import { tmdbImage } from '@/lib/images';
import { api, cn, mediaHref } from '@/lib/utils';

const TYPES = [
  ['multi', 'All'],
  ['movie', 'Movies'],
  ['tv', 'TV Shows'],
  ['person', 'Actors'],
  ['director', 'Directors'],
];

export default function SearchExperience() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const { status } = useSession();
  const q = sp.get('q') || '';
  const type = TYPES.some(([t]) => t === sp.get('type')) ? sp.get('type') : 'multi';
  const year = sp.get('year') || '';

  const [input, setInput] = useState(q);
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [results, setResults] = useState({ loading: false, items: [], page: 1, totalPages: 0, total: 0, error: null });
  const [serverHistory, setServerHistory] = useState([]);
  const local = useSearchHistory();
  const debounced = useDebounce(input, 300);
  const inputRef = useRef(null);
  const listId = 'search-suggestions';

  useEffect(() => setInput(q), [q]);
  useEffect(() => {
    if (!q) inputRef.current?.focus();
  }, [q]);

  // server-side history for signed-in users
  useEffect(() => {
    if (status !== 'authenticated') return;
    api('/api/history/searches')
      .then(({ data }) => setServerHistory(data.map((h) => h.query)))
      .catch(() => {});
  }, [status, q]);

  // typeahead suggestions
  useEffect(() => {
    const term = debounced.trim();
    if (term.length < 2 || term === q) {
      setSuggestions([]);
      return undefined;
    }
    const ctrl = new AbortController();
    setSuggestLoading(true);
    api(`/api/search/suggestions?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
      .then(({ data }) => {
        setSuggestions(data);
        setActiveIdx(-1);
      })
      .catch(() => {})
      .finally(() => setSuggestLoading(false));
    return () => ctrl.abort();
  }, [debounced, q]);

  // results for the committed query
  const fetchPage = useCallback(
    async (page) => {
      const qs = new URLSearchParams({ q, type, page: String(page) });
      if (year) qs.set('year', year);
      if (page === 1) qs.set('save', '1');
      return api(`/api/search?${qs}`);
    },
    [q, type, year],
  );

  useEffect(() => {
    if (!q) {
      setResults({ loading: false, items: [], page: 1, totalPages: 0, total: 0, error: null });
      return;
    }
    let cancelled = false;
    setResults((r) => ({ ...r, loading: true, error: null }));
    fetchPage(1)
      .then(({ data, meta }) => {
        if (!cancelled) setResults({ loading: false, items: data, page: meta.page, totalPages: meta.totalPages, total: meta.totalResults, error: null });
      })
      .catch((e) => !cancelled && setResults((r) => ({ ...r, loading: false, error: e.message })));
    return () => {
      cancelled = true;
    };
  }, [q, type, year, fetchPage]);

  const loadMore = async () => {
    setResults((r) => ({ ...r, loading: true }));
    try {
      const { data, meta } = await fetchPage(results.page + 1);
      setResults((r) => ({ ...r, loading: false, items: [...r.items, ...data], page: meta.page, totalPages: meta.totalPages }));
    } catch (e) {
      setResults((r) => ({ ...r, loading: false, error: e.message }));
    }
  };

  const commit = (term, patch = {}) => {
    const t = term.trim();
    if (!t) return;
    local.add(t);
    setFocused(false);
    setSuggestions([]);
    const next = new URLSearchParams({ q: t, type, ...(year ? { year } : {}), ...patch });
    for (const [k, v] of [...next.entries()]) if (!v) next.delete(k);
    router.push(`${pathname}?${next}`);
  };

  const setParam = (patch) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k);
    router.replace(`${pathname}?${next}`, { scroll: false });
  };

  const clearHistory = async () => {
    local.clear();
    if (status === 'authenticated') {
      await api('/api/history/searches', { method: 'DELETE' }).catch(() => {});
      setServerHistory([]);
    }
  };

  const history = [...new Set([...local.items, ...serverHistory])].slice(0, 10);
  const showDropdown = focused && (suggestions.length > 0 || (!input.trim() && history.length > 0));

  const onKeyDown = (e) => {
    if (!suggestions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      const s = suggestions[activeIdx];
      local.add(s.title);
      router.push(mediaHref(s));
    } else if (e.key === 'Escape') {
      setFocused(false);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          commit(input);
        }}
        className="relative"
      >
        <label htmlFor="search-input" className="sr-only">
          Search movies, TV shows, actors and directors
        </label>
        <Search className="pointer-events-none absolute left-5 top-1/2 h-6 w-6 -translate-y-1/2 text-vault-muted" />
        <input
          id="search-input"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          onKeyDown={onKeyDown}
          placeholder="Search movies, TV shows, actors, directors…"
          autoComplete="off"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listId}
          aria-activedescendant={activeIdx >= 0 ? `sugg-${activeIdx}` : undefined}
          className="w-full rounded-2xl border border-white/10 bg-vault-card py-5 pl-14 pr-28 text-lg shadow-card placeholder:text-vault-muted focus:border-vault-accent focus:outline-none focus:ring-4 focus:ring-vault-accent/20"
          maxLength={120}
        />
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
          {suggestLoading && <Loader2 className="h-5 w-5 animate-spin text-vault-muted" />}
          {input && (
            <button type="button" onClick={() => setInput('')} className="rounded-full p-1.5 text-vault-muted hover:bg-white/10 hover:text-white" aria-label="Clear search">
              <X className="h-5 w-5" />
            </button>
          )}
          <button type="submit" className="btn-primary px-4 py-2">
            Search
          </button>
        </div>

        {showDropdown && (
          <div id={listId} role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-white/10 bg-vault-surface/95 shadow-card backdrop-blur-xl">
            {suggestions.length > 0
              ? suggestions.map((s, i) => (
                  <Link
                    key={`${s.mediaType}-${s.id}`}
                    id={`sugg-${i}`}
                    role="option"
                    aria-selected={i === activeIdx}
                    href={mediaHref(s)}
                    onClick={() => local.add(s.title)}
                    className={cn('flex items-center gap-3 px-4 py-2.5 hover:bg-white/5', i === activeIdx && 'bg-white/10')}
                  >
                    <span className="relative h-12 w-8 shrink-0 overflow-hidden rounded bg-vault-card">
                      {s.image && <Image src={tmdbImage(s.image, 'w92')} alt="" fill sizes="32px" className="object-cover" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{s.title}</span>
                      <span className="block text-xs text-vault-muted">{s.subtitle}</span>
                    </span>
                  </Link>
                ))
              : (
                  <>
                    <div className="flex items-center justify-between px-4 pb-1 pt-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-vault-muted">Recent searches</span>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={clearHistory} className="text-xs text-vault-muted hover:text-white">
                        Clear
                      </button>
                    </div>
                    {history.map((h) => (
                      <button key={h} type="button" role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => commit(h)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-white/5">
                        <Clock className="h-4 w-4 text-vault-muted" /> {h}
                      </button>
                    ))}
                  </>
                )}
          </div>
        )}
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {TYPES.map(([t, l]) => (
          <button key={t} type="button" onClick={() => setParam({ type: t === 'multi' ? '' : t })} className={cn('chip', type === t && 'chip-active')} aria-pressed={type === t}>
            {l}
          </button>
        ))}
        {['multi', 'movie', 'tv'].includes(type) && (
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="text-vault-muted">Year</span>
            <select className="input w-auto py-1.5" value={year} onChange={(e) => setParam({ year: e.target.value })}>
              <option value="">Any</option>
              {Array.from({ length: currentYear + 2 - 1920 }, (_, i) => currentYear + 1 - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="mt-8" aria-live="polite">
        {!q && history.length > 0 && (
          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-vault-muted">Recent searches</h2>
            <div className="flex flex-wrap gap-2">
              {history.map((h) => (
                <span key={h} className="chip pr-1">
                  <button type="button" onClick={() => commit(h)}>
                    {h}
                  </button>
                  <button type="button" onClick={() => local.remove(h)} aria-label={`Remove ${h} from history`} className="rounded-full p-0.5 hover:bg-white/10">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
        {!q && !history.length && (
          <EmptyState icon={Search} title="Find your next favorite" description="Search across movies, TV shows, actors and directors." />
        )}
        {q && results.loading && !results.items.length && <GridSkeleton count={12} />}
        {q && results.error && !results.items.length && <ErrorState title="Search failed" message={results.error} />}
        {q && !results.loading && !results.error && results.items.length === 0 && (
          <EmptyState
            icon={SearchX}
            title={`No results for “${q}”`}
            description="Check the spelling, try a different category, or search for an actor or director instead."
          />
        )}
        {results.items.length > 0 && (
          <>
            <p className="mb-4 text-sm text-vault-muted">
              {results.total.toLocaleString()} result{results.total === 1 ? '' : 's'} for <span className="text-white">“{q}”</span>
            </p>
            <MediaGrid items={results.items} />
            {results.page < results.totalPages && (
              <div className="mt-8 flex justify-center">
                <button type="button" onClick={loadMore} disabled={results.loading} className="btn-secondary">
                  {results.loading && <Loader2 className="h-4 w-4 animate-spin" />} Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
