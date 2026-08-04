import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import Button from '@/components/ui/Button';
import PropertyCard from '@/components/landlord/PropertyCard';
import { fetchCurrentUser, fetchProperties, ApiUnauthorizedError, ApiClientError } from '@/lib/api';

const clientErrorMessage = (err: unknown): string =>
  err instanceof ApiClientError ? err.message : 'Something went wrong loading your properties.';

type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly err: unknown };

const attempt = async <T,>(fn: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { ok: true, value: await fn() };
  } catch (err) {
    return { ok: false, err };
  }
};

// Page is a thin shell; the Suspense boundary gives the Server Component
// tree below a real "loading" state while the HTTP fetch is in flight.
function PropertiesPage() {
  return (
    <Suspense fallback={<PropertiesSkeleton />}>
      <PropertiesContent />
    </Suspense>
  );
}

async function PropertiesContent() {
  const userResult = await attempt(fetchCurrentUser);
  if (!userResult.ok) {
    if (userResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(userResult.err)} />;
  }
  if (userResult.value.role !== 'LANDLORD') redirect('/auth/signin');

  const propertiesResult = await attempt(fetchProperties);
  if (!propertiesResult.ok) {
    if (propertiesResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(propertiesResult.err)} />;
  }
  const properties = propertiesResult.value;

  // Backend returns properties in no guaranteed order; keep newest-first,
  // matching the previous Prisma `orderBy: { createdAt: 'desc' }`.
  const sorted = [...properties].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );

  return (
    <main className="flex-1 bg-bg-1 p-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-fg-1">Properties</h1>
        <Link href="/properties/new">
          <Button variant="primary">Add property</Button>
        </Link>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-border-1 bg-surface-1 py-12">
          <p className="text-fg-2">No properties yet. Add your first property to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </main>
  );
}

// Inline loading/error states — see dashboard/page.tsx for why these stay
// local instead of a new components/shared file.
function PropertiesSkeleton() {
  return (
    <main className="flex-1 bg-bg-1 p-8" aria-busy="true" aria-label="Loading properties">
      <div className="mb-8 h-8 w-40 animate-pulse rounded-md bg-bg-3" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
        <div className="h-28 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
        <div className="h-28 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
      </div>
    </main>
  );
}

function ErrorPanel({ message }: { readonly message: string }) {
  return (
    <main className="flex-1 bg-bg-1 p-8">
      <div className="rounded-lg border border-danger bg-danger-bg p-6 text-sm text-danger" role="alert">
        {message}
      </div>
    </main>
  );
}

export default PropertiesPage;
