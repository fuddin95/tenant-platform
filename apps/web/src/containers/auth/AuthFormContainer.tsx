'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { signInAction, signUpAction } from '@/lib/actions/auth';

type Mode = 'signin' | 'signup';
type Role = 'TENANT' | 'LANDLORD';

export type AuthFormContainerProps = {
  /** Which tab is active on first render — driven by the page's `?mode=` param. */
  readonly initialMode: Mode;
  /** A fixed, user-safe error message resolved from the page's `?error=` key, if any. */
  readonly error: string | null;
};

/**
 * Resolves the backend's Google OAuth entrypoint. This MUST be
 * NEXT_PUBLIC_API_URL (the browser-visible backend origin), never a
 * server-only var: the browser itself navigates here (a top-level GET, not
 * a fetch — OAuth consent screens require a real navigation).
 */
function googleSignInUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new Error('Missing API base URL: set NEXT_PUBLIC_API_URL.');
  }
  return `${apiUrl.replace(/\/+$/, '')}/api/v1/auth/google`;
}

/**
 * Mirrors the backend's OAUTH_ENABLED. NEXT_PUBLIC_* is inlined at build time,
 * so this drops the button from the bundle rather than hiding it with CSS —
 * and it keeps googleSignInUrl() (which throws on a missing API URL) from being
 * called at all on a deployment that has switched Google off.
 */
const OAUTH_ENABLED = process.env.NEXT_PUBLIC_OAUTH_ENABLED !== 'false';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" />
    <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
    <path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6z" />
    <path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 12 2 10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.6 9.4 5.9 12 5.9z" />
  </svg>
);

/**
 * The interactive half of the sign-in/sign-up screen: mode tabs, the Google
 * OAuth entry point, and the email+password form. `'use client'` is needed
 * for the tab/role-picker state and the submit handler below.
 *
 * The submit handler calls signInAction/signUpAction directly (as a plain
 * async function called with a FormData built from the form) rather than
 * binding it as `<form action={signInAction}>`. Both are valid ways to
 * invoke a Next.js Server Action, but the installed react-dom (18.3.1, see
 * package-lock.json) predates React's native `<form action={fn}>` handling
 * and its useFormState/useFormStatus hooks — those only exist starting in
 * the React 19 / canary channel. Calling the action directly from an
 * onSubmit handler is the mechanism DocumentUploadButton.tsx already uses
 * successfully for the same reason.
 */
export default function AuthFormContainer({ initialMode, error }: AuthFormContainerProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [role, setRole] = useState<Role>('TENANT');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const action = mode === 'signup' ? signUpAction : signInAction;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    try {
      // Always ends by calling redirect() — either to the destination on
      // success, or back to /auth/signin?error=... on failure. There is no
      // "normal" resolved value to branch on here.
      await action(formData);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-form">
      <div className="auth-tab-row" role="tablist">
        <button
          type="button"
          role="tab"
          className="auth-tab"
          aria-selected={mode === 'signup'}
          onClick={() => setMode('signup')}
        >
          Create account
        </button>
        <button
          type="button"
          role="tab"
          className="auth-tab"
          aria-selected={mode === 'signin'}
          onClick={() => setMode('signin')}
        >
          Sign in
        </button>
      </div>

      <h1>{mode === 'signup' ? 'Build your vault.' : 'Welcome back.'}</h1>
      <p className="lede">
        {mode === 'signup'
          ? 'One tap to start. Free, always, for tenants.'
          : 'Pick up where you left off.'}
      </p>

      {error && (
        <div
          role="alert"
          style={{
            marginBottom: 20,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'var(--glass)',
            border: '1px solid var(--color-danger)',
            color: 'var(--color-danger)',
            fontSize: 13.5,
          }}
        >
          {error}
        </div>
      )}

      {OAUTH_ENABLED && (
        <>
          <form action={googleSignInUrl()} method="GET">
            <button
              type="submit"
              className="btn btn-block"
              style={{ justifyContent: 'center', gap: 12, marginBottom: 20 }}
            >
              <GoogleIcon />
              <span>{mode === 'signup' ? 'Continue' : 'Sign in'} with Google</span>
            </button>
          </form>

          <div className="auth-divider">or with email</div>
        </>
      )}

      {/* `key={mode}` remounts the form on tab switch so uncontrolled field
          values (and native `required`/`minLength` constraints, which differ
          between sign-in and sign-up) never leak across modes. */}
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        key={mode}
        style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        {mode === 'signup' && (
          <div className="field">
            <label htmlFor="auth-name">Full name</label>
            <input id="auth-name" name="name" type="text" placeholder="Alex Wong" autoComplete="name" required />
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            name="password"
            type="password"
            placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            minLength={mode === 'signup' ? 8 : undefined}
            required
          />
        </div>

        {mode === 'signup' && (
          <div className="field">
            <label id="auth-role-label">I am a…</label>
            <div className="auth-tab-row" role="radiogroup" aria-labelledby="auth-role-label">
              {(['TENANT', 'LANDLORD'] as const).map((r) => (
                <label key={r} className="auth-tab" aria-selected={role === r} style={{ cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="role"
                    value={r}
                    checked={role === r}
                    onChange={() => setRole(r)}
                    style={{ position: 'absolute', opacity: 0 }}
                  />
                  {r === 'TENANT' ? 'Tenant' : 'Landlord'}
                </label>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          {!isSubmitting && <Icon name="Arrow" size="sm" aria-hidden />}
        </button>
      </form>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginTop: 24,
          padding: '14px 16px',
          background: 'var(--glass)',
          borderRadius: 12,
          border: '1px solid var(--glass-border)',
        }}
      >
        <span style={{ color: 'var(--color-sage-dark)', display: 'inline-flex' }}>
          <Icon name="Lock" size="sm" />
        </span>
        <div style={{ fontSize: 12.5, color: 'var(--fg-2)', lineHeight: 1.45 }}>
          Your password is hashed and never stored in plain text. We never sell your data.
        </div>
      </div>

      <div className="auth-foot">
        {mode === 'signup' ? (
          <>
            By continuing, you agree to our <a href="#" className="link">Terms</a> and{' '}
            <a href="#" className="link">Constitution</a>. Your data is encrypted and never sold.
          </>
        ) : (
          <>
            Don&rsquo;t have an account?{' '}
            <button type="button" className="link" onClick={() => setMode('signup')} style={{ background: 'none', padding: 0, cursor: 'pointer' }}>
              Create one
            </button>
            .
          </>
        )}
      </div>
    </div>
  );
}
