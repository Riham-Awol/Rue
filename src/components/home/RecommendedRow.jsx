'use client';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import MediaRow from '@/components/media/MediaRow';
import { RowSkeleton } from '@/components/ui/Skeletons';
import { api } from '@/lib/utils';
import { useLibrary } from '@/stores/library';

const SUBTITLES = {
  personalized: 'Picked from your favorites, ratings and watch history',
  genres: 'Based on your favorite genres',
  trending: 'Popular picks this week',
};

export default function RecommendedRow() {
  const { status } = useSession();
  const libVersion = useLibrary((s) => s.favorites.length + s.watched.length + Object.keys(s.ratings).length);
  const [state, setState] = useState({ loading: true, items: [], strategy: null });

  useEffect(() => {
    if (status === 'loading') return undefined;
    const ctrl = new AbortController();
    api('/api/recommendations?limit=20', { signal: ctrl.signal })
      .then(({ data, meta }) => setState({ loading: false, items: data, strategy: meta?.strategy }))
      .catch((e) => e.name !== 'AbortError' && setState({ loading: false, items: [], strategy: null }));
    return () => ctrl.abort();
  }, [status, libVersion]);

  if (state.loading) return <RowSkeleton />;
  if (!state.items.length) return null;

  return (
    <>
      <MediaRow
        title="Recommended for You"
        eyebrow={state.strategy === 'personalized' ? 'Your taste' : undefined}
        subtitle={SUBTITLES[state.strategy]}
        items={state.items}
        renderSubtitle={(item) => item.reason || undefined}
      />
      {status === 'unauthenticated' && (
        <p className="container-vault -mt-1 text-xs text-vault-muted">
          <Link href="/register" className="text-white underline-offset-2 hover:underline">
            Create a free account
          </Link>{' '}
          to get recommendations tuned to your taste.
        </p>
      )}
    </>
  );
}
