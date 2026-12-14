'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Thin progress bar shown from the moment an internal link is clicked until
 * the new route renders, so slow page loads never look frozen.
 */
export default function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0); // 0 = hidden
  const timers = useRef([]);
  const active = useRef(false);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current.forEach(clearInterval);
    timers.current = [];
  };

  // Finish whenever the URL actually changes.
  useEffect(() => {
    if (!active.current) return;
    active.current = false;
    clear();
    setProgress(100);
    timers.current.push(setTimeout(() => setProgress(0), 250));
  }, [pathname, searchParams]);

  useEffect(() => {
    const start = () => {
      clear();
      active.current = true;
      setProgress(8);
      // ease towards 90% while waiting
      timers.current.push(setInterval(() => setProgress((p) => (p && p < 90 ? p + (90 - p) * 0.08 : p)), 200));
      // never leave the bar hanging
      timers.current.push(
        setTimeout(() => {
          active.current = false;
          setProgress(0);
        }, 15000),
      );
    };

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      clear();
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-0.5">
      <div
        className="h-full bg-vault-accent shadow-[0_0_10px_rgba(229,9,20,0.8)] transition-all duration-200 ease-out"
        style={{ width: `${progress}%`, opacity: progress ? 1 : 0 }}
      />
    </div>
  );
}
