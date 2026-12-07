'use client';
import { Play } from 'lucide-react';
import { useTrailerStore } from '@/stores/trailer';
import { cn } from '@/lib/utils';

export default function TrailerButton({ mediaType, id, title, videos, className, label = 'Watch Trailer', variant = 'primary' }) {
  const open = useTrailerStore((s) => s.open);
  return (
    <button
      type="button"
      onClick={() => open({ mediaType, id, title, videos })}
      className={cn(variant === 'primary' ? 'btn-primary' : 'btn-secondary', className)}
    >
      <Play className="h-4 w-4 fill-current" />
      {label}
    </button>
  );
}
