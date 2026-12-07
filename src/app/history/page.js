import { redirect } from 'next/navigation';
import HistoryView from '@/components/library/HistoryView';
import { auth } from '@/auth';
import { listWatched, listSearches, listRatings } from '@/lib/services/library.service';

export const metadata = { title: 'History' };
export const dynamic = 'force-dynamic';

export default async function HistoryPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?callbackUrl=/history');
  const [watched, searches, ratings] = await Promise.all([
    listWatched(session.user.id, { pageSize: 200 }),
    listSearches(session.user.id, 50),
    listRatings(session.user.id),
  ]);
  return (
    <div className="container-vault pt-24 sm:pt-28">
      <header className="mb-6">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">History</h1>
        <p className="text-sm text-vault-muted">Everything you&apos;ve watched, rated and searched.</p>
      </header>
      <HistoryView
        watched={JSON.parse(JSON.stringify(watched.items))}
        searches={JSON.parse(JSON.stringify(searches))}
        ratings={JSON.parse(JSON.stringify(ratings))}
      />
    </div>
  );
}
