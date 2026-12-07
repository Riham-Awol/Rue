// Small in-memory TTL cache with LRU eviction and in-flight request
// de-duplication. Each server instance keeps its own copy; provider fetches
// additionally use Next's data cache (`next.revalidate`) which is shared
// across instances on Vercel.

const MAX_ENTRIES = 1000;

class TTLCache {
  constructor(max = MAX_ENTRIES) {
    this.max = max;
    this.store = new Map();
    this.inflight = new Map();
  }

  get(key) {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expires < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    // refresh LRU position
    this.store.delete(key);
    this.store.set(key, hit);
    return hit.value;
  }

  set(key, value, ttlSeconds) {
    if (this.store.size >= this.max) {
      const oldest = this.store.keys().next().value;
      this.store.delete(oldest);
    }
    this.store.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
  }

  delete(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
    this.inflight.clear();
  }

  /** Return cached value or compute it once, even under concurrent calls. */
  async wrap(key, ttlSeconds, compute) {
    const cached = this.get(key);
    if (cached !== undefined) return cached;
    if (this.inflight.has(key)) return this.inflight.get(key);

    const promise = (async () => {
      try {
        const value = await compute();
        if (value !== undefined) this.set(key, value, ttlSeconds);
        return value;
      } finally {
        this.inflight.delete(key);
      }
    })();
    this.inflight.set(key, promise);
    return promise;
  }
}

const g = globalThis;
export const cache = g.__cinevaultCache ?? (g.__cinevaultCache = new TTLCache());

export const TTL = {
  short: 60 * 10, // 10 min – trending, search
  medium: 60 * 60, // 1 h – lists, details
  long: 60 * 60 * 12, // 12 h – genres, config, OMDb
  day: 60 * 60 * 24, // 24 h – YouTube search (quota-expensive)
};

export { TTLCache };
