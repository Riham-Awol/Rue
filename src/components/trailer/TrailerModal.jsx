'use client';
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Film, Loader2, Play, X } from 'lucide-react';
import { useTrailerStore } from '@/stores/trailer';
import { youtubeThumb } from '@/lib/images';
import { cn } from '@/lib/utils';

/**
 * Full-screen, Netflix-style trailer player: slim top bar with a small back
 * arrow, the video centred and letterboxed to fit any screen, and a
 * "More videos" strip underneath.
 */
export default function TrailerModal() {
  const { isOpen, title, videos, activeKey, loading, error, close, select } = useTrailerStore();
  const active = videos.find((v) => v.key === activeKey);
  const ref = useRef(null);

  // Browser / phone Back closes the trailer instead of leaving the page.
  useEffect(() => {
    if (!isOpen) return undefined;
    let closedByBack = false;
    window.history.pushState({ cvTrailer: true }, '', window.location.href);
    const onPop = () => {
      closedByBack = true;
      close();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (!closedByBack && window.history.state?.cvTrailer) window.history.back();
    };
  }, [isOpen, close]);

  // Escape, focus trap, scroll lock, focus restore.
  useEffect(() => {
    if (!isOpen) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll('button, [href], iframe, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector('[data-autofocus]')?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [isOpen, close]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} trailer`}
          className="fixed inset-0 z-[90] flex flex-col bg-black text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Top bar */}
          <div className="flex h-14 shrink-0 items-center gap-3 px-3 sm:h-16 sm:px-6">
            <button
              type="button"
              onClick={close}
              aria-label="Back"
              title="Back"
              data-autofocus
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:scale-105 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold sm:text-base">{title}</p>
              {active && <p className="truncate text-xs text-white/60">{active.name}</p>}
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close trailer"
              title="Close"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Video: letterboxed to fit whatever space is left */}
          <div className="flex min-h-0 flex-1 items-center justify-center px-0 sm:px-6 [container-type:size]">
            <div className="relative aspect-video w-[min(100cqw,calc(100cqh*16/9))] overflow-hidden bg-vault-surface/40 sm:rounded-lg">
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="h-10 w-10 animate-spin text-vault-accent" aria-label="Loading trailer" />
                </div>
              )}
              {!loading && active && (
                <iframe
                  key={active.key}
                  className="absolute inset-0 h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${active.key}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                  title={`${title} – ${active.name}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              )}
              {!loading && !active && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                  <Film className="h-12 w-12 text-vault-muted" />
                  <p className="text-lg font-semibold">No official trailer available</p>
                  <p className="max-w-md text-sm text-vault-muted">
                    {error || `We couldn't find an official trailer for ${title}. Check back later.`}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* More videos */}
          <div className="shrink-0 px-3 pb-4 pt-3 sm:px-6 sm:pb-5">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold">{videos.length > 1 ? 'More videos' : active ? active.name : ''}</h2>
              {active && (
                <p className="truncate text-[11px] text-white/50">
                  {active.official ? 'Official · ' : ''}
                  {active.channelTitle ? `${active.channelTitle} · ` : ''}via YouTube
                </p>
              )}
            </div>
            {videos.length > 1 && (
              <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 scrollbar-none" role="listbox" aria-label="Other trailers">
                {videos.slice(0, 12).map((v) => {
                  const on = v.key === activeKey;
                  return (
                    <button
                      key={v.key}
                      type="button"
                      role="option"
                      aria-selected={on}
                      onClick={() => select(v.key)}
                      className="group w-32 shrink-0 text-left focus-visible:outline-none sm:w-40"
                    >
                      <div
                        className={cn(
                          'relative aspect-video overflow-hidden rounded-md ring-2 transition',
                          on ? 'ring-white' : 'ring-transparent group-hover:ring-white/40 group-focus-visible:ring-white/70',
                        )}
                      >
                        <Image src={youtubeThumb(v.key, 'mqdefault')} alt="" fill sizes="160px" className="object-cover" />
                        <span
                          className={cn(
                            'absolute inset-0 flex items-center justify-center bg-black/40 transition',
                            on ? 'opacity-0' : 'opacity-0 group-hover:opacity-100',
                          )}
                        >
                          <Play className="h-6 w-6 fill-white" />
                        </span>
                        {on && (
                          <span className="absolute bottom-1 left-1 rounded bg-vault-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                            Playing
                          </span>
                        )}
                      </div>
                      <p className={cn('mt-1 line-clamp-1 text-xs', on ? 'text-white' : 'text-white/60 group-hover:text-white')}>
                        {v.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
