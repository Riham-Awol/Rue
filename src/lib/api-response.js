import { NextResponse } from 'next/server';
import { AppError } from './errors';

/** Consistent success envelope: { success: true, data, meta? } */
export function ok(data, { meta, status = 200, cacheSeconds } = {}) {
  const headers = {};
  if (cacheSeconds) {
    headers['Cache-Control'] = `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 2}`;
  } else {
    headers['Cache-Control'] = 'private, no-store';
  }
  return NextResponse.json({ success: true, data, ...(meta ? { meta } : {}) }, { status, headers });
}

/** Consistent error envelope: { success: false, error: { code, message, details? } } */
export function fail(status, code, message, details) {
  return NextResponse.json(
    { success: false, error: { code, message, ...(details ? { details } : {}) } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function handleError(err) {
  if (err instanceof AppError) {
    if (err.status >= 500) console.error(`[api] ${err.code}: ${err.message}`);
    return fail(err.status, err.code, err.message, err.details);
  }
  console.error('[api] unexpected error', err);
  return fail(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}

/** Wrap a route handler so thrown errors become JSON error responses. */
export function route(handler) {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      return handleError(err);
    }
  };
}

export function paginationMeta(page, totalPages, totalResults) {
  return {
    page,
    totalPages,
    totalResults,
    hasNextPage: page < totalPages,
  };
}
