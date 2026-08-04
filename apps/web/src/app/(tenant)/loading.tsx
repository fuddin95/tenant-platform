// Route-segment loading UI (Next.js App Router convention). Wraps every
// page under (tenant)/ — profile and applications — in a Suspense boundary
// while their server-side fetch resolves. The "loading" state of
// CLAUDE.md's three-states requirement for pages that fetch data
// server-side (there's no client-side spinner to write here — Server
// Components resolve before any HTML streams to the client).
const TenantLoading = () => (
  <main className="flex-1 px-4 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl animate-pulse space-y-6">
      <div className="h-8 w-48 rounded-md bg-bg-2" />
      <div className="h-24 w-full rounded-md bg-bg-2" />
      <div className="h-24 w-full rounded-md bg-bg-2" />
      <div className="h-24 w-full rounded-md bg-bg-2" />
    </div>
  </main>
);

export default TenantLoading;
