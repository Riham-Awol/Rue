import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig, PROTECTED_PAGES } from './auth.config';
import { rateLimit, clientKey } from './lib/rate-limit';

const { auth } = NextAuth(authConfig);

const STRICT_API = ['/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password', '/api/auth/callback'];

export default auth((req) => {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/api/')) {
    const strict = STRICT_API.some((p) => pathname.startsWith(p)) && req.method === 'POST';
    const ip = clientKey(req);
    const result = strict
      ? rateLimit(`strict:${ip}`, { limit: 15, windowMs: 15 * 60_000 })
      : rateLimit(`api:${ip}`, { limit: 180, windowMs: 60_000 });
    if (!result.allowed) {
      return NextResponse.json(
        { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' } },
        { status: 429, headers: { 'Retry-After': String(result.retryAfter) } },
      );
    }
    const res = NextResponse.next();
    res.headers.set('X-RateLimit-Limit', String(result.limit));
    res.headers.set('X-RateLimit-Remaining', String(result.remaining));
    return res;
  }
  const isProtected = PROTECTED_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !req.auth?.user) {
    const url = new URL('/login', req.nextUrl.origin);
    url.searchParams.set('callbackUrl', `${pathname}${req.nextUrl.search}`);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ['/api/:path*', '/watchlist/:path*', '/favorites/:path*', '/history/:path*', '/profile/:path*'],
};
