'use server';

import { z } from 'zod';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const RoleSchema = z.enum(['LANDLORD', 'TENANT']);

const TOKEN_COOKIE_NAME = 'token';
// Mirrors apps/backend/src/handlers/auth.handlers.ts COOKIE_MAX_AGE (there
// expressed in ms for Express; next/headers wants seconds). The backend
// remains the sole source of truth for the token's contents — this is only
// the cookie *policy* we apply when relaying it below.
const TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

/**
 * Resolves the backend base URL the same way apps/web/src/lib/api.ts does.
 * Duplicated (rather than imported) because this action needs the raw
 * fetch Response — specifically its Set-Cookie header, see
 * relayTokenCookie() below — which api.ts's typed client does not expose.
 */
function resolveApiBaseUrl(): string {
  const url = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new Error(
      'Missing API base URL: set API_URL (preferred, server-only) or NEXT_PUBLIC_API_URL.',
    );
  }
  return url.replace(/\/+$/, '');
}

/** Forwards every cookie on the incoming request, so the backend sees the
 * `pending_registration` cookie it minted during the OAuth callback. */
function forwardedCookieHeader(): string | undefined {
  const all = cookies().getAll();
  if (all.length === 0) return undefined;
  return all.map((c) => `${c.name}=${c.value}`).join('; ');
}

/**
 * A fetch() issued from this Next.js server to the backend is a distinct
 * HTTP exchange from the browser's request to this Server Action — the
 * browser never sees the backend's Set-Cookie header, only this server
 * does. To actually sign the user in, we read the backend's `token`
 * Set-Cookie ourselves and re-emit it on our own response.
 */
function relayTokenCookie(response: Response): void {
  const setCookieHeaders = response.headers.getSetCookie();
  const tokenHeader = setCookieHeaders.find((raw) => raw.startsWith(`${TOKEN_COOKIE_NAME}=`));
  if (!tokenHeader) return;

  const value = tokenHeader.slice(TOKEN_COOKIE_NAME.length + 1).split(';')[0];
  cookies().set(TOKEN_COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: TOKEN_MAX_AGE_SECONDS,
    path: '/',
  });
}

/**
 * Submits the tenant/landlord's chosen role to the backend to finish a
 * Google OAuth registration (POST /api/v1/auth/complete-registration).
 * The role is the ONLY thing this action sends to the backend — email and
 * name are never read from or sent by the client. The backend derives
 * identity from the signed `pending_registration` cookie it minted during
 * the OAuth callback (see apps/backend/src/handlers/auth.handlers.ts);
 * this action cannot read or verify that cookie itself, only forward it.
 */
export async function selectRole(role: 'LANDLORD' | 'TENANT'): Promise<never> {
  const parsed = RoleSchema.safeParse(role);
  if (!parsed.success) redirect('/auth/signin?error=InvalidRole');

  const cookieHeader = forwardedCookieHeader();
  const response = await fetch(`${resolveApiBaseUrl()}/api/v1/auth/complete-registration`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body: JSON.stringify({ role: parsed.data }),
    cache: 'no-store',
  }).catch((): never => {
    // fetch() itself threw — offline/DNS/connection-refused. Never expose
    // the raw cause to the client.
    redirect('/auth/signin?error=SetupFailed');
  });

  if (!response.ok) {
    // 401 means the pending-registration cookie was missing/expired/invalid;
    // anything else is an unexpected backend failure. Neither raw body is
    // ever surfaced to the client.
    redirect(response.status === 401 ? '/auth/signin?error=SessionExpired' : '/auth/signin?error=SetupFailed');
  }

  relayTokenCookie(response);

  // completeRegistration only ever runs for a brand-new account (see the
  // docstring above — it finishes a *registration*, not a login), so a new
  // TENANT here has nothing in their vault yet. Send them to /onboarding
  // (Profile/Document/TenantReference setup — TICKET-042) instead of
  // straight to /profile, matching the email+password sign-up path in
  // lib/actions/auth.ts's signUpAction.
  redirect(parsed.data === 'LANDLORD' ? '/dashboard' : '/onboarding');
}
