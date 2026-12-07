'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, Film, House, Search, Tv } from 'lucide-react';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/', label: 'Home', icon: House },
  { href: '/movies', label: 'Movies', icon: Film },
  { href: '/tv', label: 'TV', icon: Tv },
  { href: '/search', label: 'Search', icon: Search },
  { href: '/watchlist', label: 'My List', icon: Bookmark },
];

export default function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-vault-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={cn('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', active ? 'text-white' : 'text-vault-muted')} aria-current={active ? 'page' : undefined}>
                <Icon className={cn('h-5 w-5', active && 'text-vault-accent')} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
