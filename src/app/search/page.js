import { Suspense } from 'react';
import SearchExperience from '@/components/search/SearchExperience';
import { SetupNotice } from '@/components/ui/States';
import { GridSkeleton } from '@/components/ui/Skeletons';
import { isTmdbConfigured } from '@/lib/services/tmdb.service';

export async function generateMetadata({ searchParams }) {
  const { q } = await searchParams;
  return { title: q ? `Search: ${q}` : 'Search' };
}

export default function SearchPage() {
  if (!isTmdbConfigured()) return <SetupNotice />;
  return (
    <div className="container-vault max-w-5xl pt-24 sm:pt-28">
      <h1 className="mb-6 font-display text-5xl tracking-wide sm:text-6xl">Search</h1>
      <Suspense fallback={<GridSkeleton count={12} />}>
        <SearchExperience />
      </Suspense>
    </div>
  );
}
