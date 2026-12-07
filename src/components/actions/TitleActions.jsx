'use client';
import { useState } from 'react';
import { Eye, EyeOff, Heart, Loader2, Share2, Star } from 'lucide-react';
import { useLibrary } from '@/stores/library';
import { useRequireAuth } from './useRequireAuth';
import WatchlistButton from './WatchlistButton';
import TrailerButton from '@/components/trailer/TrailerButton';
import { toast } from '@/stores/toast';
import { cn } from '@/lib/utils';

export function FavoriteButton({ item }) {
  const fav = useLibrary((s) => s.favorites.includes(`${item.mediaType}:${item.id}`));
  const toggleFavorite = useLibrary((s) => s.toggleFavorite);
  const guard = useRequireAuth();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={cn('btn-icon h-11 w-11', fav && 'border-vault-accent/60 bg-vault-accent/15')}
      aria-pressed={fav}
      aria-label={fav ? 'Remove from favorites' : 'Mark as favorite'}
      title={fav ? 'Favorite' : 'Mark as favorite'}
      disabled={busy}
      onClick={() =>
        guard(async () => {
          setBusy(true);
          try {
            await toggleFavorite(item);
          } finally {
            setBusy(false);
          }
        })
      }
    >
      {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Heart className={cn('h-5 w-5', fav && 'fill-vault-accent text-vault-accent')} />}
    </button>
  );
}

export function WatchedButton({ item }) {
  const watched = useLibrary((s) => s.watched.includes(`${item.mediaType}:${item.id}`));
  const toggleWatched = useLibrary((s) => s.toggleWatched);
  const guard = useRequireAuth();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={cn('btn-icon h-11 w-11', watched && 'border-emerald-400/60 bg-emerald-500/15')}
      aria-pressed={watched}
      aria-label={watched ? 'Mark as not watched' : 'Mark as watched'}
      title={watched ? 'Watched' : 'Mark as watched'}
      disabled={busy}
      onClick={() =>
        guard(async () => {
          setBusy(true);
          try {
            await toggleWatched(item);
          } finally {
            setBusy(false);
          }
        })
      }
    >
      {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : watched ? <Eye className="h-5 w-5 text-emerald-400" /> : <EyeOff className="h-5 w-5" />}
    </button>
  );
}

export function ShareButton({ title, text }) {
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    } catch (e) {
      if (e?.name !== 'AbortError') toast.error('Could not share this link');
    }
  };
  return (
    <button type="button" className="btn-icon h-11 w-11" onClick={share} aria-label="Share" title="Share">
      <Share2 className="h-5 w-5" />
    </button>
  );
}

export function RatingInput({ item }) {
  const rating = useLibrary((s) => s.ratings[`${item.mediaType}:${item.id}`] || 0);
  const rate = useLibrary((s) => s.rate);
  const guard = useRequireAuth();
  const [hover, setHover] = useState(0);
  const shown = hover || rating;

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-medium uppercase tracking-wider text-vault-muted">Your rating</span>
      <div className="flex" role="radiogroup" aria-label="Your rating out of 10" onMouseLeave={() => setHover(0)}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} out of 10`}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            onClick={() => guard(() => rate(item, rating === n ? 0 : n))}
            className="p-0.5"
          >
            <Star className={cn('h-4 w-4 transition sm:h-5 sm:w-5', n <= shown ? 'fill-vault-gold text-vault-gold' : 'text-white/25')} />
          </button>
        ))}
      </div>
      {rating > 0 && <span className="text-sm font-semibold text-vault-gold">{rating}/10</span>}
    </div>
  );
}

export default function TitleActions({ item, videos }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <TrailerButton mediaType={item.mediaType} id={item.id} title={item.title} videos={videos?.length ? videos : undefined} label="Play Trailer" />
        <WatchlistButton item={item} />
        <FavoriteButton item={item} />
        <WatchedButton item={item} />
        <ShareButton title={item.title} text={item.overview?.slice(0, 120)} />
        <a href="#where-to-watch" className="btn-ghost px-3">
          Where to watch
        </a>
      </div>
      <RatingInput item={item} />
    </div>
  );
}
