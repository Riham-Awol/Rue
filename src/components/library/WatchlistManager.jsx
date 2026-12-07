'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Bookmark, Check, Loader2, NotebookPen, Plus, Trash2, X } from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import { EmptyState } from '@/components/ui/States';
import { RatingInput } from '@/components/actions/TitleActions';
import { tmdbImage } from '@/lib/images';
import { api, cn } from '@/lib/utils';
import { toast } from '@/stores/toast';
import { useLibrary } from '@/stores/library';

const STATUSES = [
  ['PLANNED', 'Plan to watch'],
  ['WATCHING', 'Watching'],
  ['WATCHED', 'Watched'],
  ['DROPPED', 'Dropped'],
];
const STATUS_STYLE = {
  PLANNED: 'bg-sky-500/15 text-sky-300',
  WATCHING: 'bg-vault-gold/15 text-vault-gold',
  WATCHED: 'bg-emerald-500/15 text-emerald-300',
  DROPPED: 'bg-white/10 text-vault-muted',
};

function ItemRow({ item, watchlists, onChange, onRemove }) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState(item.notes || '');
  const [busy, setBusy] = useState(false);
  const href = `/${item.mediaType === 'tv' ? 'tv' : 'movies'}/${item.tmdbId}`;

  const patch = async (body, msg) => {
    setBusy(true);
    try {
      const { data } = await api(`/api/watchlist/${item.id}`, { method: 'PATCH', body });
      onChange(data);
      if (msg) toast.success(msg);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex gap-4 rounded-xl border border-white/5 bg-vault-card p-3">
      <Link href={href} className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-md sm:w-24">
        <SafeImage src={tmdbImage(item.posterPath, 'w185')} alt={item.title} sizes="96px" className="object-cover" />
      </Link>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={href} className="line-clamp-1 font-semibold hover:text-vault-accent">
              {item.title}
            </Link>
            <p className="text-xs text-vault-muted">
              {[item.releaseYear, item.mediaType === 'tv' ? 'TV Series' : 'Movie', `Added ${new Date(item.addedAt).toLocaleDateString()}`].filter(Boolean).join(' · ')}
            </p>
          </div>
          <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold', STATUS_STYLE[item.status])}>
            {STATUSES.find(([s]) => s === item.status)?.[1]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor={`status-${item.id}`}>
            Watch status
          </label>
          <select id={`status-${item.id}`} className="input w-auto py-1.5 text-xs" value={item.status} disabled={busy} onChange={(e) => patch({ status: e.target.value }, 'Status updated')}>
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          {watchlists.length > 1 && (
            <>
              <label className="sr-only" htmlFor={`move-${item.id}`}>
                Move to watchlist
              </label>
              <select
                id={`move-${item.id}`}
                className="input w-auto py-1.5 text-xs"
                value={item.watchlistId}
                disabled={busy}
                onChange={(e) => patch({ watchlistId: e.target.value }, 'Moved')}
              >
                {watchlists.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </>
          )}
          <button type="button" className="btn-ghost px-2 py-1.5 text-xs" onClick={() => setNotesOpen((o) => !o)} aria-expanded={notesOpen}>
            <NotebookPen className="h-3.5 w-3.5" /> {item.notes ? 'Edit note' : 'Add note'}
          </button>
          <button type="button" className="btn-ghost ml-auto px-2 py-1.5 text-xs hover:text-vault-accent" disabled={busy} onClick={() => onRemove(item)} aria-label={`Remove ${item.title}`}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Remove
          </button>
        </div>

        {item.notes && !notesOpen && <p className="rounded-md bg-white/5 px-3 py-2 text-xs italic text-white/75">{item.notes}</p>}
        {notesOpen && (
          <form
            className="space-y-2"
            onSubmit={async (e) => {
              e.preventDefault();
              await patch({ notes: notes.trim() || null }, 'Note saved');
              setNotesOpen(false);
            }}
          >
            <label className="sr-only" htmlFor={`notes-${item.id}`}>
              Personal note
            </label>
            <textarea id={`notes-${item.id}`} className="input min-h-[70px] text-sm" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why do you want to watch it? Who recommended it?" />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary px-3 py-1.5 text-xs" disabled={busy}>
                <Check className="h-3.5 w-3.5" /> Save
              </button>
              <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setNotesOpen(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}
        <RatingInput item={{ id: item.tmdbId, mediaType: item.mediaType, title: item.title, posterPath: item.posterPath, year: item.releaseYear, genreIds: item.genreIds }} />
      </div>
    </li>
  );
}

export default function WatchlistManager({ initialItems, initialWatchlists }) {
  const [items, setItems] = useState(initialItems);
  const [watchlists, setWatchlists] = useState(initialWatchlists);
  const [activeList, setActiveList] = useState('all');
  const [status, setStatus] = useState('');
  const [mediaType, setMediaType] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const reloadLibrary = useLibrary((s) => s.load);

  const filtered = useMemo(
    () =>
      items.filter(
        (i) => (activeList === 'all' || i.watchlistId === activeList) && (!status || i.status === status) && (!mediaType || i.mediaType === mediaType),
      ),
    [items, activeList, status, mediaType],
  );

  const counts = useMemo(() => {
    const c = {};
    for (const i of items) c[i.watchlistId] = (c[i.watchlistId] || 0) + 1;
    return c;
  }, [items]);

  const onChange = (updated) => {
    setItems((prev) => prev.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)));
    reloadLibrary();
  };

  const onRemove = async (item) => {
    try {
      await api(`/api/watchlist/${item.id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.info(`Removed ${item.title}`);
      reloadLibrary();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const createList = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api('/api/watchlists', { method: 'POST', body: { name: newName } });
      setWatchlists((w) => [...w, data]);
      setActiveList(data.id);
      setNewName('');
      setCreating(false);
      toast.success(`Created “${data.name}”`);
      reloadLibrary();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteList = async (list) => {
    if (!window.confirm(`Delete “${list.name}” and its ${counts[list.id] || 0} titles?`)) return;
    try {
      await api(`/api/watchlists/${list.id}`, { method: 'DELETE' });
      setWatchlists((w) => w.filter((x) => x.id !== list.id));
      setItems((prev) => prev.filter((i) => i.watchlistId !== list.id));
      setActiveList('all');
      toast.info('Watchlist deleted');
      reloadLibrary();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const current = watchlists.find((w) => w.id === activeList);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Watchlists">
        <button type="button" role="tab" aria-selected={activeList === 'all'} onClick={() => setActiveList('all')} className={cn('chip', activeList === 'all' && 'chip-active')}>
          All · {items.length}
        </button>
        {watchlists.map((w) => (
          <button key={w.id} type="button" role="tab" aria-selected={activeList === w.id} onClick={() => setActiveList(w.id)} className={cn('chip', activeList === w.id && 'chip-active')}>
            {w.name} · {counts[w.id] || 0}
          </button>
        ))}
        {creating ? (
          <form onSubmit={createList} className="flex items-center gap-2">
            <label htmlFor="new-list" className="sr-only">
              New watchlist name
            </label>
            <input id="new-list" autoFocus className="input w-44 py-1.5 text-xs" maxLength={60} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Oscar Winners" />
            <button type="submit" className="btn-primary px-3 py-1.5 text-xs" disabled={!newName.trim()}>
              Create
            </button>
            <button type="button" onClick={() => setCreating(false)} className="text-vault-muted hover:text-white" aria-label="Cancel">
              <X className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setCreating(true)} className="chip border-dashed">
            <Plus className="h-3 w-3" /> New list
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select className="input w-auto py-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select className="input w-auto py-2 text-sm" value={mediaType} onChange={(e) => setMediaType(e.target.value)} aria-label="Filter by type">
          <option value="">Movies & TV</option>
          <option value="movie">Movies</option>
          <option value="tv">TV Shows</option>
        </select>
        {current && !current.isDefault && (
          <button type="button" className="btn-ghost ml-auto text-xs hover:text-vault-accent" onClick={() => deleteList(current)}>
            <Trash2 className="h-4 w-4" /> Delete “{current.name}”
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={items.length ? 'Nothing matches these filters' : 'Your watchlist is empty'}
          description={items.length ? 'Try another status or list.' : 'Tap “Add to Watchlist” on any movie or show to save it here.'}
          action={
            !items.length && (
              <Link href="/trending" className="btn-primary">
                Browse trending
              </Link>
            )
          }
        />
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {filtered.map((item) => (
            <ItemRow key={item.id} item={item} watchlists={watchlists} onChange={onChange} onRemove={onRemove} />
          ))}
        </ul>
      )}
    </div>
  );
}
