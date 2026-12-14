import Link from 'next/link';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/5 bg-vault-surface/60 pb-24 pt-12 md:pb-12">
      <div className="container-vault grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-vault-muted">
            Discover films and series, watch official trailers and find where to watch them legally. Free movies are public-domain or
            Creative Commons films played from the Internet Archive; CineVault does not host or stream copyrighted content.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-vault-muted">Explore</h2>
          <ul className="space-y-2 text-sm">
            {[
              ['/movies', 'Movies'],
              ['/tv', 'TV Shows'],
              ['/genres', 'Genres'],
              ['/trending', 'Trending'],
              ['/free', 'Free Movies'],
              ['/search', 'Search'],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-white/80 hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-vault-muted">Data sources</h2>
          <ul className="space-y-2 text-xs text-vault-muted">
            <li>
              This product uses the{' '}
              <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="text-white/80 underline-offset-2 hover:underline">
                TMDB
              </a>{' '}
              API but is not endorsed or certified by TMDB.
            </li>
            <li>
              Ratings enrichment by{' '}
              <a href="https://www.omdbapi.com" target="_blank" rel="noopener noreferrer" className="text-white/80 hover:underline">
                OMDb API
              </a>
              .
            </li>
            <li>
              Streaming availability by{' '}
              <a href="https://www.watchmode.com" target="_blank" rel="noopener noreferrer" className="text-white/80 hover:underline">
                Watchmode
              </a>{' '}
              and{' '}
              <a href="https://www.justwatch.com" target="_blank" rel="noopener noreferrer" className="text-white/80 hover:underline">
                JustWatch
              </a>{' '}
              (via TMDB).
            </li>
            <li>
              Trailers are embedded from{' '}
              <a href="https://www.youtube.com" target="_blank" rel="noopener noreferrer" className="text-white/80 hover:underline">
                YouTube
              </a>{' '}
              under the YouTube Terms of Service.
            </li>
            <li>
              Free movies are streamed from the{' '}
              <a href="https://archive.org/details/feature_films" target="_blank" rel="noopener noreferrer" className="text-white/80 hover:underline">
                Internet Archive
              </a>
              .
            </li>
          </ul>
        </div>
      </div>
      <p className="container-vault mt-10 text-xs text-vault-muted/70">© {new Date().getFullYear()} CineVault.</p>
    </footer>
  );
}
