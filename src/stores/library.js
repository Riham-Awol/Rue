'use client';
import { create } from 'zustand';
import { api, libKey, toSnapshot } from '@/lib/utils';
import { toast } from './toast';

const EMPTY = { watchlist: {}, favorites: [], watched: [], ratings: {}, watchlists: [] };

export const useLibrary = create((set, get) => ({
  ...EMPTY,
  loaded: false,
  authenticated: false,

  async load() {
    try {
      const { data } = await api('/api/library');
      if (!data) return set({ ...EMPTY, loaded: true, authenticated: false });
      set({ ...data, loaded: true, authenticated: true });
    } catch {
      set({ loaded: true });
    }
  },
  reset: () => set({ ...EMPTY, loaded: true, authenticated: false }),

  inWatchlist: (mediaType, id) => Boolean(get().watchlist[libKey(mediaType, id)]?.length),
  isFavorite: (mediaType, id) => get().favorites.includes(libKey(mediaType, id)),
  isWatched: (mediaType, id) => get().watched.includes(libKey(mediaType, id)),
  ratingOf: (mediaType, id) => get().ratings[libKey(mediaType, id)] || null,

  async addToWatchlist(item, watchlistId) {
    const { data } = await api('/api/watchlist', { method: 'POST', body: { ...toSnapshot(item), ...(watchlistId ? { watchlistId } : {}) } });
    const k = libKey(item.mediaType, item.id);
    set((s) => ({
      watchlist: {
        ...s.watchlist,
        [k]: [...(s.watchlist[k] || []).filter((e) => e.id !== data.id), { id: data.id, watchlistId: data.watchlistId, status: data.status }],
      },
    }));
    const listName = get().watchlists.find((w) => w.id === data.watchlistId)?.name || 'watchlist';
    toast.success(`Added to ${listName}`);
    return data;
  },

  async removeFromWatchlist(item) {
    const k = libKey(item.mediaType, item.id);
    const entries = get().watchlist[k] || [];
    await Promise.all(entries.map((e) => api(`/api/watchlist/${e.id}`, { method: 'DELETE' })));
    set((s) => {
      const next = { ...s.watchlist };
      delete next[k];
      return { watchlist: next };
    });
    toast.info('Removed from watchlist');
  },

  async toggleFavorite(item) {
    const k = libKey(item.mediaType, item.id);
    if (get().favorites.includes(k)) {
      await api(`/api/favorites?mediaType=${item.mediaType}&tmdbId=${item.id}`, { method: 'DELETE' });
      set((s) => ({ favorites: s.favorites.filter((f) => f !== k) }));
      toast.info('Removed from favorites');
    } else {
      await api('/api/favorites', { method: 'POST', body: toSnapshot(item) });
      set((s) => ({ favorites: [...s.favorites, k] }));
      toast.success('Added to favorites');
    }
  },

  async toggleWatched(item) {
    const k = libKey(item.mediaType, item.id);
    if (get().watched.includes(k)) {
      await api(`/api/history/watched?mediaType=${item.mediaType}&tmdbId=${item.id}`, { method: 'DELETE' });
      set((s) => ({ watched: s.watched.filter((w) => w !== k) }));
      toast.info('Marked as not watched');
    } else {
      await api('/api/history/watched', { method: 'POST', body: toSnapshot(item) });
      set((s) => ({
        watched: [...s.watched, k],
        watchlist: s.watchlist[k] ? { ...s.watchlist, [k]: s.watchlist[k].map((e) => ({ ...e, status: 'WATCHED' })) } : s.watchlist,
      }));
      toast.success('Marked as watched');
    }
  },

  async rate(item, rating) {
    const k = libKey(item.mediaType, item.id);
    if (!rating) {
      await api(`/api/ratings?mediaType=${item.mediaType}&tmdbId=${item.id}`, { method: 'DELETE' });
      set((s) => {
        const r = { ...s.ratings };
        delete r[k];
        return { ratings: r };
      });
      return;
    }
    await api('/api/ratings', { method: 'POST', body: { ...toSnapshot(item), rating } });
    set((s) => ({ ratings: { ...s.ratings, [k]: rating } }));
    toast.success(`Rated ${rating}/10`);
  },
}));
