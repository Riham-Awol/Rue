import { GridSkeleton } from '@/components/ui/Skeletons';

export default function Loading() {
  return (
    <div className="container-vault pt-28">
      <div className="skeleton mb-3 h-12 w-64" />
      <div className="skeleton mb-8 h-4 w-80" />
      <GridSkeleton />
    </div>
  );
}
