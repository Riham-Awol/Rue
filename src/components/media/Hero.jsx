'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Info } from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import TrailerButton from '@/components/trailer/TrailerButton';
import WatchlistButton from '@/components/actions/WatchlistButton';
import RatingBadge from './RatingBadge';
import { tmdbImage } from '@/lib/images';
import { cn, mediaHref } from '@/lib/utils';

const INTERVAL = 9000;

export default function Hero({ items, genreMap = {}, eyebrow = 'Featured Today' }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const item = items[index];

  useEffect(() => {
    if (items.length < 2 || paused) return undefined;
    const t = setInterval(() => setIndex((i) => (i + 1) % items.length), INTERVAL);
    return () => clearInterval(t);
  }, [items.length, paused]);

  if (!item) return null;
  const genres = (item.genreIds || []).map((id) => genreMap[id]).filter(Boolean).slice(0, 3);

  return (
    <section
      className="relative flex min-h-[78vh] w-full items-end overflow-hidden sm:min-h-[85vh] lg:min-h-[min(85vh,900px)]"
      aria-roledescription="carousel"
      aria-label="Featured titles"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={`${item.mediaType}-${item.id}`}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        >
          <SafeImage
            src={tmdbImage(item.backdropPath, 'w1280') || tmdbImage(item.posterPath, 'w780')}
            alt=""
            priority={index === 0}
            sizes="100vw"
            className="object-cover object-top"
          />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-r from-vault-bg via-vault-bg/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-vault-bg via-vault-bg/10 to-black/40" />

      {/* Content flows in normal layout (top padding clears the navbar), so long
          titles or a late-loading font grow the banner instead of overlapping the menu. */}
      <div className="container-vault relative flex w-full flex-col justify-end pb-24 pt-28 sm:pb-32 sm:pt-32">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${item.mediaType}-${item.id}`}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="max-w-2xl"
          >
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-vault-gold">
              <span className="h-px w-8 bg-vault-gold" /> {eyebrow}
            </p>
            <h1
              className={cn(
                'line-clamp-3 font-display leading-[0.95] tracking-wide text-balance drop-shadow-2xl',
                item.title.length > 24
                  ? 'text-4xl sm:text-5xl lg:text-6xl xl:text-7xl'
                  : 'text-5xl sm:text-6xl lg:text-7xl xl:text-8xl',
              )}
            >
              {item.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/85">
              <RatingBadge value={item.rating} size="md" />
              {item.year && <span>{item.year}</span>}
              <span className="rounded border border-white/30 px-1.5 py-0.5 text-[11px] uppercase">{item.mediaType === 'tv' ? 'Series' : 'Movie'}</span>
              {genres.map((g) => (
                <span key={g} className="chip">
                  {g}
                </span>
              ))}
            </div>
            <p className="mt-4 line-clamp-3 max-w-xl text-sm text-white/80 sm:text-base">{item.overview}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <TrailerButton mediaType={item.mediaType} id={item.id} title={item.title} />
              <Link href={mediaHref(item)} className="btn-secondary">
                <Info className="h-4 w-4" /> More Info
              </Link>
              <WatchlistButton item={item} variant="icon" />
            </div>
          </motion.div>
        </AnimatePresence>

        {items.length > 1 && (
          <div className="absolute bottom-12 left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-32 sm:left-auto sm:right-6 sm:translate-x-0 lg:right-12" role="tablist" aria-label="Choose featured title">
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${it.title}`}
                onClick={() => setIndex(i)}
                className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-8 bg-vault-accent' : 'w-3 bg-white/40 hover:bg-white/70')}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
