'use client';
import Image from 'next/image';
import { useEffect } from 'react';
import { ArrowLeft, Film, Loader2, X } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { useTrailerStore } from '@/stores/trailer';
import { youtubeThumb } from '@/lib/images';
import { cn } from '@/lib/utils';

export default function TrailerModal() {
  const { isOpen, title, videos, activeKey, loading, error, close, select } = useTrailerStore();
  const active = videos.find((v) => v.key === activeKey);

  // Let the browser / phone Back button close the trailer instead of leaving the page.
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

  return (
    <Modal open={isOpen} onClose={close} label={`${title} trailer`} size="xl" showClose={false}>
      <div className="flex items-center gap-3 border-b border-white/10 bg-vault-bg/80 px-3 py-2.5 sm:px-4">
        <button type="button" onClick={close} className="btn-ghost px-3 py-1.5 text-white" data-autofocus>
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</p>
        <button type="button" onClick={close} className="btn-icon h-9 w-9" aria-label="Close trailer">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="relative aspect-video max-h-[70vh] w-full bg-black">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-vault-accent" aria-label="Loading trailer" />
          </div>
        )}
        {!loading && active && (
          <iframe
            key={active.key}
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${active.key}?autoplay=1&rel=0&modestbranding=1`}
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
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {active && <h2 className="text-sm font-medium text-white/90">{active.name}</h2>}
          {active && (
            <p className="text-xs text-vault-muted">
              {active.official ? 'Official · ' : ''}
              {active.channelTitle ? `${active.channelTitle} · ` : ''}Video via YouTube
            </p>
          )}
        </div>
        {videos.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none" role="listbox" aria-label="Other trailers">
            {videos.slice(0, 10).map((v) => (
              <button
                key={v.key}
                type="button"
                role="option"
                aria-selected={v.key === activeKey}
                onClick={() => select(v.key)}
                className={cn(
                  'group w-44 shrink-0 text-left',
                  v.key === activeKey ? 'opacity-100' : 'opacity-60 hover:opacity-100',
                )}
              >
                <div className={cn('relative aspect-video overflow-hidden rounded-md border-2', v.key === activeKey ? 'border-vault-accent' : 'border-transparent')}>
                  <Image src={youtubeThumb(v.key, 'mqdefault')} alt="" fill sizes="176px" className="object-cover" />
                </div>
                <p className="mt-1 line-clamp-2 text-xs">{v.name}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
