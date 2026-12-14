import Link from 'next/link';
import { Award, Calendar, Clock } from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import RatingBadge from '@/components/media/RatingBadge';
import TitleActions from '@/components/actions/TitleActions';
import BackButton from '@/components/ui/BackButton';
import { tmdbImage } from '@/lib/images';
import { formatDate } from '@/lib/utils';

export default function DetailHero({ item, meta = [], card }) {
  const omdb = item.omdb;
  const discoverBase = item.mediaType === 'tv' ? '/tv' : '/movies';
  return (
    <section className="relative">
      {/* Clipped to the hero so the backdrop never paints over the sections below */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[85vh] max-h-[860px]">
          <SafeImage src={tmdbImage(item.backdropPath, 'w1280')} alt="" priority sizes="100vw" className="object-cover object-top opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-r from-vault-bg via-vault-bg/80 to-vault-bg/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-vault-bg via-vault-bg/40 to-transparent" />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-vault-bg to-transparent" />
      </div>
      <div className="container-vault relative pt-20 lg:pt-24">
        <BackButton fallback={discoverBase} />
      </div>
      <div className="container-vault relative grid gap-8 pb-10 pt-6 md:grid-cols-[minmax(0,260px)_1fr] md:pt-8 lg:grid-cols-[minmax(0,300px)_1fr] lg:gap-12">
        <div className="mx-auto w-48 sm:w-56 md:mx-0 md:w-full">
          <div className="relative aspect-[2/3] overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/10">
            <SafeImage src={tmdbImage(item.posterPath, 'w500')} alt={`${item.title} poster`} priority sizes="300px" className="object-cover" />
          </div>
        </div>
        <div className="min-w-0">
          {item.tagline && <p className="mb-2 text-sm italic text-vault-gold">“{item.tagline}”</p>}
          <h1 className="font-display text-5xl leading-none tracking-wide text-balance sm:text-6xl lg:text-7xl">{item.title}</h1>
          {item.originalTitle && item.originalTitle !== item.title && <p className="mt-1 text-sm text-vault-muted">{item.originalTitle}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/85">
            {item.certification && <span className="rounded border border-white/40 px-1.5 py-0.5 text-xs">{item.certification}</span>}
            {item.releaseDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-vault-muted" /> {formatDate(item.releaseDate)}
              </span>
            )}
            {meta.map((m) => (
              <span key={m} className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-vault-muted" /> {m}
              </span>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            {item.rating > 0 && (
              <div className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
                <RatingBadge value={item.rating} size="md" />
                <span className="text-xs text-vault-muted">TMDB · {item.voteCount?.toLocaleString()} votes</span>
              </div>
            )}
            {omdb?.imdbRating && (
              <a
                href={`https://www.imdb.com/title/${omdb.imdbId || item.imdbId}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg bg-[#F5C518]/10 px-3 py-2 hover:bg-[#F5C518]/20"
              >
                <span className="rounded bg-[#F5C518] px-1.5 py-0.5 text-xs font-black text-black">IMDb</span>
                <span className="text-sm font-semibold">{omdb.imdbRating}</span>
                <span className="text-xs text-vault-muted">{omdb.imdbVotes} votes</span>
              </a>
            )}
            {omdb?.rottenTomatoes && (
              <span className="rounded-lg bg-white/5 px-3 py-2 text-sm">
                🍅 <span className="font-semibold">{omdb.rottenTomatoes}</span>
              </span>
            )}
            {omdb?.metacritic && (
              <span className="rounded-lg bg-white/5 px-3 py-2 text-sm">
                Metacritic <span className="font-semibold">{omdb.metacritic}</span>
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {item.genres?.map((g) => (
              <Link key={g.id} href={`${discoverBase}?genres=${g.id}`} className="chip">
                {g.name}
              </Link>
            ))}
          </div>

          <p className="mt-5 max-w-3xl text-base leading-relaxed text-white/85">{item.overview || omdb?.plot || 'No overview available yet.'}</p>

          {omdb?.awards && (
            <p className="mt-4 flex items-start gap-2 text-sm text-vault-gold">
              <Award className="mt-0.5 h-4 w-4 shrink-0" /> {omdb.awards}
            </p>
          )}

          {card}

          <div className="mt-6">
            <TitleActions item={item} videos={item.videos} />
          </div>
        </div>
      </div>
    </section>
  );
}
