'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Device-local search history (used for guests; mirrored to DB when signed in). */
export const useSearchHistory = create(
  persist(
    (set) => ({
      items: [],
      add: (q) =>
        set((s) => {
          const query = q.trim();
          if (!query) return s;
          return { items: [query, ...s.items.filter((i) => i.toLowerCase() !== query.toLowerCase())].slice(0, 12) };
        }),
      remove: (q) => set((s) => ({ items: s.items.filter((i) => i !== q) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'cv-search-history' },
  ),
);

/** Recently opened titles, powering "Continue Exploring". */
export const useRecentlyViewed = create(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((s) => ({
          items: [
            item,
            ...s.items.filter((i) => !(i.id === item.id && i.mediaType === item.mediaType)),
          ].slice(0, 20),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: 'cv-recently-viewed' },
  ),
);
