'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, ChevronDown, Heart, History, LogOut, Menu, Search, User, X } from 'lucide-react';
import Logo from './Logo';
import { cn } from '@/lib/utils';

export const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/movies', label: 'Movies' },
  { href: '/tv', label: 'TV Shows' },
  { href: '/genres', label: 'Genres' },
  { href: '/trending', label: 'Trending' },
  { href: '/free', label: 'Free Movies' },
  { href: '/watchlist', label: 'My Watchlist' },
];

const isActive = (pathname, href) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

function Avatar({ user, size = 32 }) {
  const [broken, setBroken] = useState(false);
  const initial = (user?.name || '?').charAt(0).toUpperCase();
  if (user?.avatarVersion && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/profile/avatar?v=${user.avatarVersion}`}
        alt=""
        width={size}
        height={size}
        onError={() => setBroken(true)}
        className="rounded-md object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex items-center justify-center rounded-md bg-gradient-to-br from-vault-accent to-red-900 text-sm font-bold"
      style={{ width: size, height: size }}
    >
      {initial}
    </span>
  );
}

function UserMenu() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (status === 'loading') return <div className="skeleton h-8 w-8" />;
  if (!session?.user)
    return (
      <Link href="/login" className="btn-primary px-4 py-2">
        Sign In
      </Link>
    );

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-md p-1 hover:bg-white/5"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar user={session.user} />
        <ChevronDown className={cn('h-4 w-4 transition', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute right-0 mt-2 w-56 overflow-hidden rounded-lg border border-white/10 bg-vault-surface/95 py-1 shadow-card backdrop-blur-xl"
          >
            <div className="border-b border-white/5 px-4 py-3">
              <p className="truncate text-sm font-semibold">{session.user.name}</p>
              <p className="truncate text-xs text-vault-muted">{session.user.email}</p>
            </div>
            {[
              { href: '/profile', label: 'Profile & Settings', icon: User },
              { href: '/watchlist', label: 'My Watchlist', icon: Bookmark },
              { href: '/favorites', label: 'Favorites', icon: Heart },
              { href: '/history', label: 'History', icon: History },
            ].map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-white/90 hover:bg-white/5">
                <Icon className="h-4 w-4 text-vault-muted" /> {label}
              </Link>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="flex w-full items-center gap-3 border-t border-white/5 px-4 py-2.5 text-left text-sm text-white/90 hover:bg-white/5"
            >
              <LogOut className="h-4 w-4 text-vault-muted" /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled || mobileOpen ? 'bg-vault-bg/95 shadow-lg shadow-black/40 backdrop-blur-xl' : 'bg-gradient-to-b from-black/80 to-transparent',
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-vault-accent focus:px-3 focus:py-2">
        Skip to content
      </a>
      <nav className="container-vault flex h-16 items-center gap-6 lg:h-[72px]" aria-label="Main">
        <button type="button" className="text-white lg:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={mobileOpen}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
        <Logo className="text-2xl lg:text-3xl" />
        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={cn(
                  'relative rounded-md px-3 py-2 text-sm font-medium transition',
                  isActive(pathname, l.href) ? 'text-white' : 'text-white/70 hover:text-white',
                )}
              >
                {l.label}
                {isActive(pathname, l.href) && (
                  <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-vault-accent" />
                )}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-3">
          <form onSubmit={submit} role="search" className="hidden md:block">
            <label className="relative block">
              <span className="sr-only">Search titles and people</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-vault-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Titles, people, genres"
                className="w-44 rounded-full border border-white/10 bg-black/40 py-2 pl-9 pr-4 text-sm backdrop-blur transition-all placeholder:text-vault-muted focus:w-64 focus:border-vault-accent focus:outline-none xl:w-56"
              />
            </label>
          </form>
          <Link href="/search" className="btn-icon h-9 w-9 md:hidden" aria-label="Search">
            <Search className="h-4 w-4" />
          </Link>
          <UserMenu />
        </div>
      </nav>
      <AnimatePresence>
        {mobileOpen && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="container-vault overflow-hidden border-t border-white/5 lg:hidden"
          >
            {[...NAV_LINKS, { href: '/search', label: 'Search' }].map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={cn('block border-b border-white/5 py-3.5 text-base', isActive(pathname, l.href) ? 'font-semibold text-vault-accent' : 'text-white/85')}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}

export { Avatar };
