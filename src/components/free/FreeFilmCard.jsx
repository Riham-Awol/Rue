'use client';
import Link from 'next/link';
import { memo, useState } from 'react';
import { Film, Play } from 'lucide-react';
import { cn, formatRuntime } from '@/lib/utils';

/** Archive thumbnails come in every shape: letterbox them over a blurred copy. */
export function FreeThumb({ src, alt, className, priority = false }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn('overflow-hidden bg-vault-card', className || 'relative')}>
      {!failed && src ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" loading={priority ? 'eager' : 'lazy'} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-contain transition duration-500 group-hover/card:scale-105"
          />
        </>
      ) : (
        <div role="img" aria-label={alt} className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-vault-card to-vault-surface text-vault-muted/40">
          <Film className="h-10 w-10" strokeWidth={1.25} />
        </div>
      )}
    </div>
  );
}

function FreeFilmCard({ film, className, priority }) {
  const meta = [film.year, film.runtime ? formatRuntime(film.runtime) : null].filter(Boolean).join(' · ');
  return (
    <Link
      href={`/free/${encodeURIComponent(film.id)}`}
      className={cn('group/card block shrink-0 focus-visible:outline-none', className)}
      aria-label={`${film.title}${film.year ? ` (${film.year})` : ''} – watch free`}
    >
      <div className="relative aspect-video overflow-hidden rounded-lg shadow-card ring-1 ring-white/5 transition duration-300 group-hover/card:-translate-y-1 group-hover/card:ring-vault-accent/60 group-hover/card:shadow-glow group-focus-visible/card:ring-2 group-focus-visible/card:ring-white">
        <FreeThumb src={film.thumbnail} alt={film.title} className="absolute inset-0" priority={priority} />
        <span className="absolute left-2 top-2 rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black">Free</span>
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition duration-300 group-hover/card:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black shadow-lg">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>
      </div>
      <p className="mt-2 line-clamp-1 text-sm font-medium text-white/90 group-hover/card:text-white">{film.title}</p>
      <p className="text-xs text-vault-muted">{[film.form, meta || film.license.short].filter(Boolean).join(' · ')}</p>
    </Link>
  );
}

export default memo(FreeFilmCard);
