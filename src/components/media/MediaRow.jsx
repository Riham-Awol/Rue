'use client';
import Link from 'next/link';
import { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import PosterCard from './PosterCard';
import { cn } from '@/lib/utils';

export default function MediaRow({ title, items, href, subtitle, ranked = false, eyebrow, renderSubtitle }) {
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
  }, [update, items]);

  const scroll = (dir) => {
    const el = scroller.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  if (!items?.length) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5 }}
      className="group/row relative py-3 sm:py-4"
      aria-label={title}
    >
      <div className="container-vault mb-3 flex items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-vault-gold">{eyebrow}</p>}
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
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label={`Scroll ${title} left`}
          className={cn(
            'absolute left-0 top-0 z-10 hidden h-[calc(100%-2.75rem)] w-12 items-center justify-center bg-gradient-to-r from-vault-bg to-transparent opacity-0 transition group-hover/row:opacity-100 md:flex',
            !canLeft && 'pointer-events-none !opacity-0',
          )}
        >
          <ChevronLeft className="h-8 w-8" />
        </button>
        <div
          ref={scroller}
          onScroll={update}
          className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:scroll-px-6 sm:px-6 lg:scroll-px-12 lg:px-12"
        >
          {items.map((item, i) => (
            <PosterCard
              key={`${item.mediaType}-${item.id}`}
              item={item}
              rank={ranked ? i + 1 : undefined}
              subtitle={renderSubtitle ? renderSubtitle(item) : undefined}
              className="w-[38vw] snap-start sm:w-[24vw] md:w-[18vw] lg:w-[13.5vw] xl:w-[11vw] 2xl:w-[10vw]"
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label={`Scroll ${title} right`}
          className={cn(
            'absolute right-0 top-0 z-10 hidden h-[calc(100%-2.75rem)] w-12 items-center justify-center bg-gradient-to-l from-vault-bg to-transparent opacity-0 transition group-hover/row:opacity-100 md:flex',
            !canRight && 'pointer-events-none !opacity-0',
          )}
        >
          <ChevronRight className="h-8 w-8" />
        </button>
      </div>
    </motion.section>
  );
}
