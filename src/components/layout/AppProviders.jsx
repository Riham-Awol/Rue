'use client';
import { useEffect } from 'react';
import { SessionProvider, useSession } from 'next-auth/react';
import { useLibrary } from '@/stores/library';
import TrailerModal from '@/components/trailer/TrailerModal';
import Toaster from '@/components/ui/Toaster';

function LibrarySync() {
  const { status } = useSession();
  const { load, reset } = useLibrary();
  useEffect(() => {
    if (status === 'authenticated') load();
    else if (status === 'unauthenticated') reset();
  }, [status, load, reset]);
  return null;
}

export default function AppProviders({ children, session }) {
  return (
    <SessionProvider session={session}>
      <LibrarySync />
      {children}
      <TrailerModal />
      <Toaster />
    </SessionProvider>
  );
}
