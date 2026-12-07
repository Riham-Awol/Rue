'use client';
import { useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from '@/stores/toast';

/** Returns a guard: runs `fn` when signed in, otherwise sends the visitor to /login. */
export function useRequireAuth() {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(
    async (fn) => {
      if (status !== 'authenticated') {
        toast.info('Sign in to save titles to your library');
        router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
        return;
      }
      try {
        await fn();
      } catch (e) {
        if (e.status === 401) router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
        toast.error(e.message || 'Something went wrong');
      }
    },
    [status, router, pathname],
  );
}
