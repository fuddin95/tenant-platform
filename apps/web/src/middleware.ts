import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// In-memory sliding-window rate limiter — MVP only.
// For multi-instance production, replace with Redis (e.g. Upstash).
const rateLimitStore = new Map<string, readonly number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX       = 20;     // requests per window per IP

function isRateLimited(ip: string): boolean {
  const now        = Date.now();
  const timestamps = (rateLimitStore.get(ip) ?? []).filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) return true;
  rateLimitStore.set(ip, [...timestamps, now]);
  return false;
}

// Auth is now the Express backend's JWT, held in an httpOnly `token`
// cookie this Next.js server cannot and must not decode — it doesn't hold
// the backend's signing secret, and the backend re-verifies the token on
// every request regardless. This middleware only does a cheap
// cookie-presence check to bounce obviously signed-out visitors; role-based
// gating (e.g. a tenant hitting /dashboard) is enforced server-side by the
// backend, not here.
const TOKEN_COOKIE_NAME = 'token';

export default function middleware(req: NextRequest): NextResponse {
  const { pathname } = req.nextUrl;

  // Public share link route — rate limited, security headers, no auth check
  if (pathname.startsWith('/v/')) {
    const ip = req.headers.get('x-forwarded-for') ?? 'unknown';
    if (isRateLimited(ip)) {
      return new NextResponse(null, { status: 429 });
    }
    const response = NextResponse.next();
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }

  if (pathname.startsWith('/dashboard') || pathname.startsWith('/vault')) {
    if (!req.cookies.has(TOKEN_COOKIE_NAME)) {
      return NextResponse.redirect(new URL('/auth/signin', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/vault/:path*', '/v/:path*'],
};
