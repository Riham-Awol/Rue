// Sliding-window rate limiter keyed by client identifier. In-memory (per
// instance) — for multi-region production traffic swap the store for Redis
// (e.g. Upstash) behind the same interface.

const buckets = globalThis.__cvRateBuckets ?? (globalThis.__cvRateBuckets = new Map());

export function rateLimit(key, { limit = 60, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const windowStart = now - windowMs;
  const hits = (buckets.get(key) || []).filter((t) => t > windowStart);

  if (hits.length >= limit) {
    buckets.set(key, hits);
    const retryAfter = Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000));
    return { allowed: false, remaining: 0, retryAfter, limit };
  }

  hits.push(now);
  buckets.set(key, hits);

  // opportunistic cleanup
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.length || v[v.length - 1] < windowStart) buckets.delete(k);
  }
  return { allowed: true, remaining: limit - hits.length, retryAfter: 0, limit };
}

export function clientKey(req) {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0].trim() : req.headers.get('x-real-ip')) || 'anonymous';
}
