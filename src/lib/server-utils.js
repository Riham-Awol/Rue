import 'server-only';

/** Run a loader and return { data } or { error } instead of throwing. */
export async function settle(promise) {
  try {
    return { data: await promise, error: null };
  } catch (error) {
    console.error('[page] loader failed:', error.message);
    return { data: null, error };
  }
}

export const isNotFound = (err) => err?.status === 404 || err?.upstreamStatus === 404;
export const isNotConfigured = (err) => err?.code === 'PROVIDER_NOT_CONFIGURED';
