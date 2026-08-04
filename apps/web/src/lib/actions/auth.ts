'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { logoutAccount } from '@/lib/api';

const TOKEN_COOKIE_NAME = 'token';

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
