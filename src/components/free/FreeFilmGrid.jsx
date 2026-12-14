'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import FreeFilmCard from './FreeFilmCard';
import { api } from '@/lib/utils';

export default function FreeFilmGrid({ initial, params = {} }) {
  const [items, setItems] = useState(initial.results);
  const [page, setPage] = useState(initial.page);
  const [totalPages, setTotalPages] = useState(initial.totalPages);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const sentinel = useRef(null);
  const hasMore = page < totalPages;

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ ...params, page: String(page + 1) });
      const { data, meta } = await api(`/api/free-films?${qs}`);
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...data.filter((i) => !seen.has(i.id))];
      });
      setPage(meta.page);
      setTotalPages(meta.totalPages);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, page, params]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || error) return undefined;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && loadMore(), { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, hasMore, error]);

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((f, i) => (
          <FreeFilmCard key={f.id} film={f} priority={i < 5} />
        ))}
      </div>
      <div ref={sentinel} className="flex flex-col items-center gap-3 py-10">
        {loading && <Loader2 className="h-7 w-7 animate-spin text-vault-accent" aria-label="Loading more" />}
        {error && <p className="text-sm text-vault-accent">Couldn&apos;t load more films: {error}</p>}
        {hasMore && !loading && (
          <button type="button" onClick={loadMore} className="btn-secondary">
            Load more
          </button>
        )}
        {!hasMore && items.length > 0 && <p className="text-xs text-vault-muted">You&apos;ve reached the end · {items.length} films</p>}
      </div>
    </div>
  );
}
