'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import FreeFilmCard from './FreeFilmCard';
import { cn } from '@/lib/utils';

export default function FreeFilmRow({ title, subtitle, eyebrow, films, href }) {
  const scroller = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 8);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update, films]);

  if (!films?.length) return null;
  const scroll = (dir) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.85, behavior: 'smooth' });
  const arrow = 'absolute top-0 z-10 hidden h-[calc(100%-3rem)] w-12 items-center justify-center opacity-0 transition group-hover/row:opacity-100 md:flex';

  return (
    <section className="group/row relative py-3 sm:py-4" aria-label={title}>
      <div className="container-vault mb-3 flex items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">{eyebrow}</p>}
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-vault-muted sm:text-sm">{subtitle}</p>}
        </div>
        {href && (
          <Link href={href} className="shrink-0 text-xs font-semibold text-vault-muted transition hover:text-white sm:text-sm">
            See all <ChevronRight className="inline h-4 w-4" />
          </Link>
        )}
      </div>
      <div className="relative">
        <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`} className={cn(arrow, 'left-0 bg-gradient-to-r from-vault-bg to-transparent', !canLeft && 'pointer-events-none !opacity-0')}>
          <ChevronLeft className="h-8 w-8" />
        </button>
        <div
          ref={scroller}
          onScroll={update}
          className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:scroll-px-6 sm:px-6 lg:scroll-px-12 lg:px-12"
        >
          {films.map((f) => (
            <FreeFilmCard key={f.id} film={f} className="w-[62vw] snap-start sm:w-[38vw] md:w-[30vw] lg:w-[22vw] xl:w-[18vw]" />
          ))}
        </div>
        <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} right`} className={cn(arrow, 'right-0 bg-gradient-to-l from-vault-bg to-transparent', !canRight && 'pointer-events-none !opacity-0')}>
          <ChevronRight className="h-8 w-8" />
        </button>
      </div>
    </section>
  );
}
