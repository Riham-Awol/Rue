import { ProviderError } from './errors';

/**
 * fetch JSON from an upstream provider with timeout, one retry on transient
 * failures (5xx / 429 / network) and Next.js data-cache revalidation.
 */
export async function fetchJson(provider, url, { headers, revalidate = 3600, timeoutMs = 8000, retries = 1 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json', ...headers },
        signal: controller.signal,
        next: { revalidate },
      });
      if (res.ok) return await res.json();

      const transient = res.status >= 500 || res.status === 429;
      lastError = new ProviderError(provider, `request failed with status ${res.status}`, {
        status: res.status === 404 ? 404 : 502,
        upstreamStatus: res.status,
      });
      if (!transient) throw lastError;
    } catch (err) {
      if (err instanceof ProviderError && !(err.upstreamStatus >= 500 || err.upstreamStatus === 429)) throw err;
      lastError =
        err instanceof ProviderError
          ? err
          : new ProviderError(provider, err.name === 'AbortError' ? 'request timed out' : 'network error', {
              cause: err,
            });
    } finally {
      clearTimeout(timer);
    }
    if (attempt < retries) await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
  }
  throw lastError;
}

export function buildUrl(base, path, params = {}) {
  const url = new URL(base.replace(/\/$/, '') + path);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}
