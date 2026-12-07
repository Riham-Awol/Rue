import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function RatingBadge({ value, label = 'TMDB', className, size = 'sm' }) {
  if (value === null || value === undefined || value === 0) return null;
  return (
    <span
      className={cn('inline-flex items-center gap-1 font-semibold text-vault-gold', size === 'sm' ? 'text-xs' : 'text-sm', className)}
      title={`${label} rating ${value}/10`}
    >
      <Star className={cn('fill-vault-gold', size === 'sm' ? 'h-3 w-3' : 'h-4 w-4')} />
      {Number(value).toFixed(1)}
      <span className="sr-only">{label} rating out of 10</span>
    </span>
  );
}
