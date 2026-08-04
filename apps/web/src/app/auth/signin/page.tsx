const ERROR_MESSAGES: Record<string, string> = {
  SessionExpired: 'Your session expired. Please try again.',
  SetupFailed: 'Account setup failed. Please try again.',
  InvalidRole: 'Invalid role selected.',
};

type Props = {
  readonly searchParams: Promise<{ readonly error?: string }>;
};

/**
 * Resolves the backend's Google OAuth entrypoint. This MUST be
 * NEXT_PUBLIC_API_URL (the browser-visible backend origin), never the
 * server-only API_URL: the browser itself navigates here (a top-level GET,
 * not a fetch — OAuth consent screens require a real navigation), so the
 * URL has to be reachable from the browser, not just from this server.
 */
function googleSignInUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new Error('Missing API base URL: set NEXT_PUBLIC_API_URL.');
  }
  return `${apiUrl.replace(/\/+$/, '')}/api/v1/auth/google`;
}

export default async function SignInPage({ searchParams }: Props) {
  const { error: errorKey } = await searchParams;
  const error = errorKey ? (ERROR_MESSAGES[errorKey] ?? null) : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg-1 px-4">
      <div className="w-full max-w-sm refract">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-2xl text-fg-1">RentalTrust</h1>
        </div>

        <div className="glass p-6 space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-lg font-semibold text-fg-1">Welcome back</h2>
            <p className="text-sm text-fg-2">Sign in to continue</p>
          </div>

          {error && (
            <div className="rounded-md bg-danger-bg p-3 text-sm text-danger" role="alert">
              {error}
            </div>
          )}

          {/*
            Plain HTML navigation — no fetch, no Server Action. Google's
            consent screen requires a real top-level redirect; the browser
            GETs the backend URL directly and the backend takes it from
            there (redirect to Google, then to its own /google/callback).
          */}
          <form action={googleSignInUrl()} method="GET">
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-border-1 rounded-lg bg-surface-1 hover:bg-bg-2 transition-colors duration-150 text-sm font-medium text-fg-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
