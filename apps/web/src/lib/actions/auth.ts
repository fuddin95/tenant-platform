'use server';

import { z } from 'zod';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { logoutAccount } from '@/lib/api';

const TOKEN_COOKIE_NAME = 'token';
// Mirrors apps/backend/src/handlers/auth.handlers.ts COOKIE_MAX_AGE — see the
// identical constant (and comment) in lib/actions/selectRole.ts.
const TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

/**
 * Signs the current user out. Calls the backend's POST /auth/logout so it
 * can clear its own view of the session, then always clears the `token`
 * cookie on our own response regardless of whether that call succeeded —
 * a server-to-server fetch's Set-Cookie is invisible to the browser (see
 * relayTokenCookie in lib/actions/selectRole.ts for the sign-in side of
 * this same issue), so an explicit clear here is what actually signs the
 * browser out.
 */
export const signOutAction = async (): Promise<never> => {
  try {
    await logoutAccount();
  } catch {
    // Never block sign-out on a backend/network failure — clearing the
    // cookie below is what matters for the browser's session state.
  }

  cookies().delete(TOKEN_COOKIE_NAME);
  redirect('/');
};

// ── Email + password sign-in / sign-up ──────────────────────────────────
//
// A fetch() issued from this Server Action to the backend is a distinct
// HTTP exchange from the browser's request to this action — the browser
// never sees the backend's Set-Cookie, only this server does. relayTokenCookie
// below reads it and re-emits it on our own response, exactly like
// lib/actions/selectRole.ts does for the Google OAuth path. resolveApiBaseUrl
// and relayTokenCookie are duplicated (not imported) for the same reason
// selectRole.ts gives: this needs the raw fetch Response, which
// lib/api.ts's typed client does not expose.

function resolveApiBaseUrl(): string {
  const url = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new Error(
      'Missing API base URL: set API_URL (preferred, server-only) or NEXT_PUBLIC_API_URL.',
    );
  }
  return url.replace(/\/+$/, '');
}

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

const SignInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const SignUpSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['LANDLORD', 'TENANT']),
});

type AuthenticatedUser = { readonly role: 'LANDLORD' | 'TENANT' };

/**
 * Where a signed-in user lands right after auth succeeds. A brand-new
 * TENANT has nothing in their vault yet, so they go to /onboarding
 * (Profile/Document/TenantReference setup — TICKET-042) instead of straight
 * to /profile. Everyone else goes to their normal landing surface.
 */
function destinationFor(role: 'LANDLORD' | 'TENANT', isNewAccount: boolean): string {
  if (role === 'LANDLORD') return '/dashboard';
  return isNewAccount ? '/onboarding' : '/profile';
}

/**
 * Signs an existing user in with email + password (POST /api/v1/auth/login).
 * Bound directly as a `<form action={signInAction}>` — on failure it
 * redirects back to /auth/signin with a fixed error key (never the raw
 * backend message), matching the pattern already used for the Google OAuth
 * path in lib/actions/selectRole.ts.
 */
export async function signInAction(formData: FormData): Promise<never> {
  const parsed = SignInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) redirect('/auth/signin?mode=signin&error=InvalidInput');

  const response = await fetch(`${resolveApiBaseUrl()}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.data),
    cache: 'no-store',
  }).catch((): never => {
    // fetch() itself threw — offline/DNS/connection-refused.
    redirect('/auth/signin?mode=signin&error=SetupFailed');
  });

  if (!response.ok) {
    // 401 = wrong email/password (or a Google-only account); anything else
    // is an unexpected backend failure. Neither raw body is ever exposed.
    redirect(`/auth/signin?mode=signin&error=${response.status === 401 ? 'InvalidCredentials' : 'SetupFailed'}`);
  }

  relayTokenCookie(response);
  const user = (await response.json()) as AuthenticatedUser;
  redirect(destinationFor(user.role, false));
}

/**
 * Registers a brand-new email + password account (POST /api/v1/auth/register).
 * The backend requires a role up front on this path — unlike the Google
 * OAuth flow, which defers role choice to /auth/complete-registration once
 * identity is verified (see RegisterSchema in
 * apps/backend/src/handlers/auth.handlers.ts) — so the sign-up form must
 * collect it directly.
 */
export async function signUpAction(formData: FormData): Promise<never> {
  const parsed = SignUpSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
    role: formData.get('role'),
  });
  if (!parsed.success) redirect('/auth/signin?mode=signup&error=InvalidInput');

  const response = await fetch(`${resolveApiBaseUrl()}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.data),
    cache: 'no-store',
  }).catch((): never => {
    redirect('/auth/signin?mode=signup&error=SetupFailed');
  });

  if (!response.ok) {
    // register() only ever throws ValidationError('Email already
    // registered') (400) given input this action already validated the
    // same shape of client-side — any other status is an unexpected
    // backend failure. See apps/backend/src/services/auth.service.ts.
    redirect(`/auth/signin?mode=signup&error=${response.status === 400 ? 'EmailTaken' : 'SetupFailed'}`);
  }

  relayTokenCookie(response);
  const user = (await response.json()) as AuthenticatedUser;
  redirect(destinationFor(user.role, true));
}
