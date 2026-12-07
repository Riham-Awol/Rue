'use client';
import { useEffect } from 'react';
import { useRecentlyViewed } from '@/stores/local';

/** Records the title in this device's "Continue Exploring" list. */
export default function TrackView({ item }) {
  const add = useRecentlyViewed((s) => s.add);
  useEffect(() => {
    add(item);
  }, [add, item]);
  return null;
}
