// Route-segment loading UI (Next.js App Router convention). Wraps every
// page under apply/ (the public listing page and the confirm-application
// page) in a Suspense boundary while their server-side fetch resolves —
// the "loading" state of CLAUDE.md's three-states requirement for pages
// that fetch data server-side.
const ApplyLoading = () => (
  <div className="flex-1 flex items-center justify-center px-4 py-12">
    <div className="w-full max-w-xl animate-pulse">
      <div className="mb-12 flex justify-center">
        <div className="h-9 w-48 rounded-md bg-bg-2" />
      </div>
      <div className="rounded-lg border border-border-1 bg-surface-1 p-8">
        <div className="mb-1 h-8 w-3/4 rounded-md bg-bg-2" />
        <div className="mb-6 h-4 w-1/3 rounded-md bg-bg-2" />
        <div className="mb-8 h-4 w-1/2 rounded-md bg-bg-2" />
        <div className="h-10 w-full rounded-md bg-bg-2" />
      </div>
    </div>
  </div>
);

export default ApplyLoading;
