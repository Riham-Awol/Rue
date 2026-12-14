'use client';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Goes back in history when the visitor came from inside CineVault,
 * otherwise (opened from a shared link) navigates to `fallback`.
 */
export default function BackButton({ fallback = '/', label = 'Back', className }) {
  const router = useRouter();
  const goBack = () => {
    const cameFromHere = typeof document !== 'undefined' && document.referrer.startsWith(window.location.origin);
    if (cameFromHere && window.history.length > 1) router.back();
    else router.push(fallback);
  };
  return (
    <button
      type="button"
      onClick={goBack}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/10',
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" /> {label}
    </button>
  );
}
