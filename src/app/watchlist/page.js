import { redirect } from 'next/navigation';
import WatchlistManager from '@/components/library/WatchlistManager';
import { auth } from '@/auth';
import { getWatchlistItems, listWatchlists } from '@/lib/services/library.service';

export const metadata = { title: 'My Watchlist' };
export const dynamic = 'force-dynamic';

export default async function WatchlistPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?callbackUrl=/watchlist');
  const [items, watchlists] = await Promise.all([getWatchlistItems(session.user.id), listWatchlists(session.user.id)]);
  return (
    <div className="container-vault pt-24 sm:pt-28">
      <header className="mb-6">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">My Watchlist</h1>
        <p className="text-sm text-vault-muted">Organize what to watch next, track progress and keep notes.</p>
      </header>
      <WatchlistManager initialItems={JSON.parse(JSON.stringify(items))} initialWatchlists={JSON.parse(JSON.stringify(watchlists))} />
    </div>
  );
}
