'use client';
import { useEffect, useRef, useState } from 'react';
import { BookmarkCheck, Check, ChevronDown, Loader2, Plus } from 'lucide-react';
import { useLibrary } from '@/stores/library';
import { useRequireAuth } from './useRequireAuth';
import { cn } from '@/lib/utils';

/**
 * variant "icon": round toggle (hero/cards).
 * variant "full": button + dropdown to pick a specific watchlist.
 */
export default function WatchlistButton({ item, variant = 'full', className }) {
  const key = `${item.mediaType}:${item.id}`;
  const entries = useLibrary((s) => s.watchlist[key]);
  const watchlists = useLibrary((s) => s.watchlists);
  const authenticated = useLibrary((s) => s.authenticated);
  const { addToWatchlist, removeFromWatchlist } = useLibrary();
  const guard = useRequireAuth();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const inList = Boolean(entries?.length);

  useEffect(() => {
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const run = (fn) =>
    guard(async () => {
      setBusy(true);
      try {
        await fn();
      } finally {
        setBusy(false);
      }
    });

  const toggle = () => run(() => (inList ? removeFromWatchlist(item) : addToWatchlist(item)));

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className={cn('btn-icon h-11 w-11', className)}
        aria-pressed={inList}
        aria-label={inList ? 'Remove from watchlist' : 'Add to watchlist'}
        title={inList ? 'In your watchlist' : 'Add to watchlist'}
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : inList ? <Check className="h-5 w-5 text-emerald-400" /> : <Plus className="h-5 w-5" />}
      </button>
    );
  }

  const listIds = new Set((entries || []).map((e) => e.watchlistId));

  return (
    <div className={cn('relative inline-flex', className)} ref={ref}>
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={inList}
        className={cn('btn-secondary rounded-r-none', inList && 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25')}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : inList ? <BookmarkCheck className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        {inList ? 'In Watchlist' : 'Add to Watchlist'}
      </button>
      <button
        type="button"
        className="btn-secondary rounded-l-none border-l border-white/10 px-2.5"
        aria-label="Choose watchlist"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (authenticated ? setOpen((o) => !o) : guard(async () => {}))}
      >
        <ChevronDown className="h-4 w-4" />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-lg border border-white/10 bg-vault-surface py-1 shadow-card">
          <p className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-vault-muted">Save to…</p>
          {watchlists.map((w) => (
            <button
              key={w.id}
              type="button"
              role="menuitemcheckbox"
              aria-checked={listIds.has(w.id)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-white/5"
              onClick={() =>
                run(async () => {
                  if (!listIds.has(w.id)) await addToWatchlist(item, w.id);
                  setOpen(false);
                })
              }
            >
              <span className="truncate">{w.name}</span>
              {listIds.has(w.id) && <Check className="h-4 w-4 text-emerald-400" />}
            </button>
          ))}
          <a href="/watchlist" className="block border-t border-white/5 px-4 py-2.5 text-xs text-vault-muted hover:bg-white/5 hover:text-white">
            Manage watchlists →
          </a>
        </div>
      )}
    </div>
  );
}
