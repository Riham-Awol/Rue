import Link from 'next/link';
import SafeImage from '@/components/ui/SafeImage';
import { tmdbImage } from '@/lib/images';

export default function CastRail({ cast }) {
  if (!cast?.length) return null;
  return (
    <section aria-labelledby="cast-heading">
      <h2 id="cast-heading" className="section-title mb-4">
        Top Cast
      </h2>
      <ul className="flex gap-4 overflow-x-auto pb-2 scrollbar-none">
        {cast.slice(0, 20).map((p) => (
          <li key={`${p.id}-${p.character}`} className="w-28 shrink-0 sm:w-32">
            <Link href={`/person/${p.id}`} className="group block">
              <div className="relative aspect-square overflow-hidden rounded-full ring-2 ring-white/5 transition group-hover:ring-vault-accent">
                <SafeImage src={tmdbImage(p.profilePath, 'w185')} alt={p.name} fallback="person" sizes="128px" className="object-cover" />
              </div>
              <p className="mt-2 line-clamp-1 text-center text-sm font-medium group-hover:text-white">{p.name}</p>
              <p className="line-clamp-1 text-center text-xs text-vault-muted">{p.character}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
