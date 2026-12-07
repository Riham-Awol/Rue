import Link from 'next/link';

const GRADIENTS = [
  'from-red-700/80 to-red-950',
  'from-amber-600/70 to-stone-900',
  'from-indigo-700/70 to-slate-950',
  'from-emerald-700/70 to-zinc-950',
  'from-fuchsia-700/70 to-zinc-950',
  'from-sky-700/70 to-slate-950',
];

export default function GenreRail({ genres, mediaType = 'movie' }) {
  if (!genres?.length) return null;
  const base = mediaType === 'tv' ? '/tv' : '/movies';
  return (
    <section className="py-4" aria-labelledby="genre-rail">
      <div className="container-vault mb-3 flex items-end justify-between">
        <h2 id="genre-rail" className="section-title">
          Browse by Genre
        </h2>
        <Link href="/genres" className="text-sm font-semibold text-vault-muted hover:text-white">
          All genres
        </Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:px-6 lg:px-12">
        {genres.map((g, i) => (
          <li key={g.id} className="shrink-0">
            <Link
              href={`${base}?genres=${g.id}`}
              className={`flex h-24 w-44 items-end rounded-xl bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]} p-4 font-semibold ring-1 ring-white/10 transition hover:-translate-y-1 hover:ring-vault-gold/60 sm:w-52`}
            >
              {g.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
