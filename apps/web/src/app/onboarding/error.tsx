'use client'; // Next.js App Router error boundaries must be Client Components.

type OnboardingErrorProps = {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
};

// Route-segment error UI — the "error" state of CLAUDE.md's three-states
// requirement. Catches anything page.tsx rethrows that isn't an expected 401
// (that redirects directly). Never renders error.message: api.ts already
// guarantees safe messages for typed errors, but an unexpected throw (e.g. a
// bug, not an ApiClientError) could carry raw internal text.
const OnboardingError = ({ reset }: OnboardingErrorProps) => (
  <div style={{ display: 'flex', minHeight: '60vh', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
    <div className="card" style={{ maxWidth: 420, textAlign: 'center' }}>
      <p style={{ color: 'var(--fg-2)', marginBottom: 16 }}>
        Something went wrong loading your vault setup. Please try again.
      </p>
      <button type="button" className="btn btn-primary" onClick={reset}>
        Try again
      </button>
    </div>
  </div>
);

export default OnboardingError;
