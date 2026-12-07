import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function Logo({ className }) {
  return (
    <Link href="/" className={cn('group flex items-center gap-1 font-display text-3xl tracking-wider', className)} aria-label="CineVault home">
      <span className="text-vault-accent drop-shadow-[0_0_12px_rgba(229,9,20,0.5)]">CINE</span>
      <span className="text-white">VAULT</span>
      <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-vault-gold transition group-hover:scale-150" />
    </Link>
  );
}
