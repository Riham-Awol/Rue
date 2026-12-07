import { cn } from '@/lib/utils';

export function PosterSkeleton({ className }) {
  return (
    <div className={cn('shrink-0', className)}>
      <div className="skeleton aspect-[2/3] w-full rounded-lg" />
      <div className="skeleton mt-2 h-3 w-3/4" />
    </div>
  );
}

export function RowSkeleton({ title = true }) {
  return (
    <section className="container-vault py-4" aria-busy="true" aria-label="Loading">
      {title && <div className="skeleton mb-4 h-6 w-48" />}
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <PosterSkeleton key={i} className="w-[38vw] sm:w-[24vw] md:w-[18vw] lg:w-[13.5vw] xl:w-[11vw]" />
        ))}
      </div>
    </section>
  );
}

export function GridSkeleton({ count = 18 }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <PosterSkeleton key={i} />
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative h-[70vh] min-h-[480px] w-full bg-vault-surface">
      <div className="container-vault absolute inset-x-0 bottom-24 space-y-4">
        <div className="skeleton h-14 w-2/3 max-w-xl" />
        <div className="skeleton h-4 w-1/2 max-w-lg" />
        <div className="skeleton h-4 w-1/3 max-w-md" />
        <div className="flex gap-3 pt-2">
          <div className="skeleton h-11 w-40" />
          <div className="skeleton h-11 w-32" />
        </div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div>
      <HeroSkeleton />
      <RowSkeleton />
    </div>
  );
}
