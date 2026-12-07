'use client';
import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { ExternalLink, Globe, Loader2, MapPin, RefreshCw, Tv } from 'lucide-react';
import { api, cn } from '@/lib/utils';
import { FEATURED_REGIONS, regionName } from '@/lib/regions';
import { ErrorState } from '@/components/ui/States';

const CATEGORY_LABEL = {
  subscription: 'Stream (subscription)',
  free: 'Stream free',
  tv_provider: 'With TV provider',
  rent: 'Rent',
  buy: 'Buy',
  other: 'Other',
};

function ProviderLogo({ provider }) {
  const [failed, setFailed] = useState(false);
  if (!provider.logo || failed) {
    return (
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white/10 text-lg font-bold">
        {provider.name.charAt(0)}
      </span>
    );
  }
  return (
    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white/5">
      <Image src={provider.logo} alt="" fill sizes="48px" className="object-cover" onError={() => setFailed(true)} />
    </span>
  );
}

export default function WhereToWatch({ mediaType, id, title, initialRegion }) {
  const [region, setRegion] = useState(initialRegion);
  const [state, setState] = useState({ loading: true, data: null, error: null });

  const load = useCallback(
    async (r) => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const { data } = await api(`/api/${mediaType === 'tv' ? 'tv' : 'movies'}/${id}/providers?region=${r}`);
        setState({ loading: false, data, error: null });
      } catch (e) {
        setState({ loading: false, data: null, error: e.message });
      }
    },
    [mediaType, id],
  );

  useEffect(() => {
    load(region);
  }, [load, region]);

  const changeRegion = (r) => {
    setRegion(r);
    // remember the choice for this browser (signed-in users can also set it in their profile)
    fetch('/api/region', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ region: r }) }).catch(() => {});
  };

  const data = state.data;
  const groups = {};
  for (const p of data?.providers || []) (groups[p.category] ||= []).push(p);
  const regionOptions = [...new Set([region, ...FEATURED_REGIONS, ...(data?.otherRegions || []).map((o) => o.code)])];

  return (
    <section id="where-to-watch" className="scroll-mt-24" aria-labelledby="wtw-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="wtw-heading" className="section-title flex items-center gap-2">
            <Tv className="h-5 w-5 text-vault-accent" /> Where to Watch
          </h2>
          <p className="mt-1 text-sm text-vault-muted">Official, legal viewing options for {title}.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <MapPin className="h-4 w-4 text-vault-gold" />
          <span className="sr-only">Region</span>
          <select value={region} onChange={(e) => changeRegion(e.target.value)} className="input w-auto py-2 pr-8">
            {regionOptions.map((code) => (
              <option key={code} value={code}>
                {regionName(code)} ({code})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-5">
        {state.loading && (
          <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-vault-card p-6 text-sm text-vault-muted">
            <Loader2 className="h-5 w-5 animate-spin text-vault-accent" /> Checking legal providers in {regionName(region)}…
          </div>
        )}

        {!state.loading && state.error && (
          <ErrorState
            title="Streaming availability could not be retrieved"
            message={state.error}
            action={
              <button type="button" className="btn-secondary" onClick={() => load(region)}>
                <RefreshCw className="h-4 w-4" /> Retry
              </button>
            }
          />
        )}

        {!state.loading && data && (
          <div className="space-y-5">
            <p className={cn('rounded-lg px-4 py-3 text-sm', data.available ? 'bg-emerald-500/10 text-emerald-200' : 'bg-vault-gold/10 text-vault-gold')}>
              {data.message}
            </p>

            {Object.entries(groups).map(([category, providers]) => (
              <div key={category}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-vault-muted">{CATEGORY_LABEL[category] || category}</h3>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {providers.map((p) => (
                    <li key={`${p.providerId}-${p.category}`}>
                      <a
                        href={p.url || undefined}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        aria-disabled={!p.url}
                        className={cn(
                          'flex items-center gap-3 rounded-xl border border-white/5 bg-vault-card p-3 transition',
                          p.url ? 'hover:border-vault-accent/50 hover:bg-vault-card/70' : 'pointer-events-none opacity-70',
                        )}
                      >
                        <ProviderLogo provider={p} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{p.name}</span>
                          <span className="block text-xs text-vault-muted">
                            {[
                              CATEGORY_LABEL[p.category],
                              p.withAds && 'with ads',
                              p.format,
                              p.price != null && `$${p.price.toFixed(2)}`,
                              p.seasons && `${p.seasons} season${p.seasons > 1 ? 's' : ''}`,
                              data.regionName,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          <span className="block text-[10px] text-vault-muted/70">
                            via {p.source === 'watchmode' ? 'Watchmode' : 'JustWatch (TMDB)'}
                          </span>
                        </span>
                        {p.url && <ExternalLink className="h-4 w-4 shrink-0 text-vault-muted" />}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {!data.available && data.otherRegions?.length > 0 && (
              <div className="rounded-xl border border-white/5 bg-vault-card p-4 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <Globe className="h-4 w-4 text-vault-muted" /> Listed in {data.otherRegions.length} other region
                  {data.otherRegions.length > 1 ? 's' : ''}
                </p>
                <p className="mt-1 text-xs text-vault-muted">
                  These options are <strong>not</strong> confirmed for {data.regionName}. Switch region only if you are located there.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {data.otherRegions.slice(0, 16).map((r) => (
                    <button key={r.code} type="button" className="chip" onClick={() => changeRegion(r.code)}>
                      {r.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-vault-muted/80">
              Data retrieved {new Date(data.retrievedAt).toLocaleString()} ·{' '}
              Sources:{' '}
              {Object.entries(data.sources)
                .map(([k, v]) => `${k === 'tmdb' ? 'JustWatch via TMDB' : 'Watchmode'} (${v.status.replace('_', ' ')})`)
                .join(', ')}
              . Availability changes frequently; confirm on the provider&apos;s site.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
