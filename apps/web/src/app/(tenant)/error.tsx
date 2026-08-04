'use client' // Next.js App Router error boundaries must be Client Components.

type TenantErrorProps = {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
};

// Route-segment error UI — the "error" state of CLAUDE.md's three-states
// requirement, for profile/applications. Catches anything those pages
// rethrow that isn't an expected 401 (those redirect directly). Never
// renders error.message: api.ts already guarantees safe messages for typed
// errors, but an unexpected throw (e.g. a bug, not an ApiClientError)
// could carry raw internal text.
const TenantError = ({ reset }: TenantErrorProps) => (
  <main className="flex-1 px-4 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl rounded-md border border-border-1 bg-bg-2 p-6 text-center">
      <p className="mb-4 text-fg-2">Something went wrong loading this page. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md bg-sage px-4 py-2 text-sm font-medium text-white hover:opacity-90"
      >
        Try again
      </button>
    </div>
  </main>
);

export default TenantError;
