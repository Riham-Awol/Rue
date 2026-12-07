'use client';
import { useEffect, useState } from 'react';
import MediaRow from '@/components/media/MediaRow';
import { useRecentlyViewed } from '@/stores/local';

export default function ContinueExploring() {
  const items = useRecentlyViewed((s) => s.items);
  const clear = useRecentlyViewed((s) => s.clear);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || !items.length) return null;
  return (
    <div className="relative">
      <MediaRow title="Continue Exploring" subtitle="Titles you recently opened on this device" items={items} />
      <button type="button" onClick={clear} className="container-vault -mt-1 block text-left text-xs text-vault-muted hover:text-white">
        Clear
      </button>
    </div>
  );
}
