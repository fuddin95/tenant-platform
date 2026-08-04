'use client' // Next.js App Router error boundaries must be Client Components.

type ApplyErrorProps = {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
};

// Route-segment error UI — the "error" state of CLAUDE.md's three-states
// requirement. Catches anything the public apply pages rethrow that isn't
// an expected 404 (those call notFound() directly, which this boundary
// does not intercept). Never renders error.message: api.ts already
// guarantees safe messages for typed errors, but an unexpected throw
// (e.g. a bug, not an ApiClientError) could carry raw internal text.
const ApplyError = ({ reset }: ApplyErrorProps) => (
  <div className="flex-1 flex items-center justify-center px-4 py-12">
    <div className="w-full max-w-xl text-center">
      <div className="rounded-lg border border-border-1 bg-surface-1 p-8">
        <p className="mb-4 text-fg-2">
          Something went wrong loading this page. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-sage px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Try again
        </button>
      </div>
    </div>
  </div>
);

export default ApplyError;
