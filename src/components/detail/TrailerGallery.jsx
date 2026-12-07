'use client';
import Image from 'next/image';
import { Play } from 'lucide-react';
import { useTrailerStore } from '@/stores/trailer';
import { youtubeThumb } from '@/lib/images';

export default function TrailerGallery({ videos, title }) {
  const open = useTrailerStore((s) => s.open);
  if (!videos?.length) return null;
  return (
    <section aria-labelledby="trailers-heading">
      <h2 id="trailers-heading" className="section-title mb-4">
        Official Trailers & Teasers
      </h2>
      <ul className="flex gap-4 overflow-x-auto pb-2 scrollbar-none">
        {videos.slice(0, 8).map((v) => (
          <li key={v.key} className="w-64 shrink-0 sm:w-72">
            <button
              type="button"
              className="group block w-full text-left"
              onClick={() => open({ title, videos: [v, ...videos.filter((x) => x.key !== v.key)] })}
              aria-label={`Play ${v.name}`}
            >
              <div className="relative aspect-video overflow-hidden rounded-lg bg-vault-card">
                <Image src={youtubeThumb(v.key)} alt="" fill sizes="288px" className="object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/10">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-vault-accent shadow-glow transition group-hover:scale-110">
                    <Play className="h-5 w-5 fill-white" />
                  </span>
                </span>
                {v.official && <span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase">Official</span>}
              </div>
              <p className="mt-2 line-clamp-1 text-sm font-medium">{v.name}</p>
              <p className="text-xs text-vault-muted">{v.type}</p>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
