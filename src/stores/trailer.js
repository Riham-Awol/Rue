'use client';
import { create } from 'zustand';
import { api } from '@/lib/utils';

export const useTrailerStore = create((set, get) => ({
  isOpen: false,
  title: '',
  videos: [],
  activeKey: null,
  loading: false,
  error: null,
  source: null,

  /** Open the player. Pass `videos` when already known, else they are fetched. */
  async open({ mediaType, id, title, videos }) {
    set({ isOpen: true, title, videos: videos || [], activeKey: videos?.[0]?.key || null, loading: !videos?.length, error: null });
    if (videos?.length) return;
    try {
      const { data, meta } = await api(`/api/${mediaType === 'tv' ? 'tv' : 'movies'}/${id}/trailers`);
      if (!get().isOpen) return;
      set({ videos: data, activeKey: data[0]?.key || null, loading: false, source: meta?.source });
    } catch (e) {
      set({ loading: false, error: e.message });
    }
  },
  select: (key) => set({ activeKey: key }),
  close: () => set({ isOpen: false, activeKey: null }),
}));
