'use client';
import Link from 'next/link';
import { memo, useState } from 'react';
import { Check, Play, Plus, Loader2 } from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import RatingBadge from './RatingBadge';
import { tmdbImage } from '@/lib/images';
import { cn, mediaHref } from '@/lib/utils';
import { useTrailerStore } from '@/stores/trailer';
import { useLibrary } from '@/stores/library';
import { useRequireAuth } from '@/components/actions/useRequireAuth';

function PosterCard({ item, className, priority = false, showActions = true, subtitle, rank }) {
  const openTrailer = useTrailerStore((s) => s.open);
  const inList = useLibrary((s) => Boolean(s.watchlist[`${item.mediaType}:${item.id}`]?.length));
  const { addToWatchlist, removeFromWatchlist } = useLibrary();
  const guard = useRequireAuth();
  const [busy, setBusy] = useState(false);

  const isPerson = item.mediaType === 'person';
  const title = isPerson ? item.name : item.title;
  const image = tmdbImage(isPerson ? item.profilePath : item.posterPath, 'w342');

  const toggleList = () =>
    guard(async () => {
      setBusy(true);
      try {
        if (inList) await removeFromWatchlist(item);
        else await addToWatchlist(item);
      } finally {
        setBusy(false);
      }
    });

  return (
    <div className={cn('group/card relative shrink-0', className)}>
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-vault-card shadow-card ring-1 ring-white/5 transition duration-300 group-hover/card:-translate-y-1 group-hover/card:ring-vault-accent/60 group-hover/card:shadow-glow">
        <SafeImage
          src={image}
          alt={title}
          fallback={isPerson ? 'person' : 'film'}
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 15vw"
          className="object-cover transition duration-500 group-hover/card:scale-105"
          priority={priority}
        />
        {rank && (
          <span className="absolute left-0 top-0 rounded-br-lg bg-vault-accent px-2 py-0.5 font-display text-lg leading-tight">{rank}</span>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent opacity-0 transition duration-300 group-hover/card:opacity-100 group-focus-within/card:opacity-100" />
        <Link href={mediaHref(item)} className="absolute inset-0 z-[1]" aria-label={`${title}${item.year ? ` (${item.year})` : ''}`} />
        {!isPerson && showActions && (
          <div className="absolute inset-x-0 bottom-0 z-[2] flex translate-y-2 items-center gap-2 p-2.5 opacity-0 transition duration-300 group-hover/card:translate-y-0 group-hover/card:opacity-100 group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100">
            <button
              type="button"
              onClick={() => openTrailer({ mediaType: item.mediaType, id: item.id, title })}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition hover:scale-110"
              aria-label={`Play ${title} trailer`}
            >
              <Play className="h-4 w-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={toggleList}
              disabled={busy}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/50 bg-black/50 transition hover:scale-110 hover:border-white"
              aria-label={inList ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
              aria-pressed={inList}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : inList ? <Check className="h-4 w-4 text-emerald-400" /> : <Plus className="h-4 w-4" />}
            </button>
            <RatingBadge value={item.rating} className="ml-auto" />
          </div>
        )}
      </div>
      <div className="mt-2 px-0.5">
        <p className="line-clamp-1 text-sm font-medium text-white/90">{title}</p>
        <p className="line-clamp-1 text-xs text-vault-muted">
          {subtitle ??
            (isPerson
              ? item.knownForDepartment
              : [item.year, item.mediaType === 'tv' ? 'Series' : 'Movie'].filter(Boolean).join(' · '))}
        </p>
      </div>
    </div>
  );
}

export default memo(PosterCard);
