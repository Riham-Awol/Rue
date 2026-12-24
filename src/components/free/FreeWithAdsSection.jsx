import Link from 'next/link';
import { Tv } from 'lucide-react';
import MediaRow from '@/components/media/MediaRow';
import * as tmdb from '@/lib/services/tmdb.service';
import { settle } from '@/lib/server-utils';
import { FEATURED_REGIONS, regionName } from '@/lib/regions';
import { cn } from '@/lib/utils';

const recentFrom = () => `${new Date().getUTCFullYear() - 8}-01-01`;

async function freeWithAds(region) {
  const { data } = await settle(
    tmdb.discover('movie', { monetization: 'free|ads', watchRegion: region, sort: 'popularity.desc', releaseFrom: recentFrom(), minVotes: 50 }),
  );
  return data?.results || [];
}

/**
 * Recent movies that licensed free, ad-supported services (Tubi, Pluto TV,
 * Plex, YouTube…) carry in one country, from TMDB / JustWatch data.
 * The country is always named; another country is only shown when the
 * visitor picks it, and is labelled as such.
 */
export default async function FreeWithAdsSection({ homeRegion, region, hrefFor }) {
  if (!tmdb.isTmdbConfigured()) return null;
  const items = await freeWithAds(region);
  const name = regionName(region);
  const isHome = region === homeRegion;
  const others = FEATURED_REGIONS.filter((r) => r !== homeRegion);

  return (
    <section className="mb-10 border-y border-white/5 bg-vault-surface/30 py-6">
      <div className="container-vault">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-vault-gold">
          <Tv className="h-3.5 w-3.5" /> New movies · free with ads
        </p>
        <h2 className="section-title mt-0.5">Free on streaming services in {name}</h2>
        <p className="mt-1 max-w-3xl text-xs text-vault-muted sm:text-sm">
          Recent films that licensed services such as Tubi, Pluto TV, Plex or YouTube offer free with ads. Open a movie to see the trailer
          and legal viewing links. Availability data by JustWatch via TMDB.{!isHome && ` These are catalog results for ${name}, not a guarantee of availability at your location.`}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-vault-muted">Country:</span>
          <Link href={hrefFor(homeRegion)} className={cn('chip', isHome && 'chip-active')} aria-current={isHome}>
            {regionName(homeRegion)}
          </Link>
          {others.map((r) => (
            <Link key={r} href={hrefFor(r)} scroll={false} className={cn('chip', r === region && 'chip-active')} aria-current={r === region}>
              {regionName(r)}
            </Link>
          ))}
        </div>
      </div>
      {items.length > 0 ? (
        <div className="mt-2">
          <MediaRow title="Popular right now" items={items} />
        </div>
      ) : (
        <p className="container-vault mt-4 text-sm text-vault-muted">
          No free, ad-supported services list recent movies for {name} yet. Free services like these launch country by country, so
          this can change. Other regional catalogs are informational only.
        </p>
      )}
    </section>
  );
}
