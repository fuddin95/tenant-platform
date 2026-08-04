import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import {
  fetchCurrentUser,
  fetchProperties,
  fetchPropertyApplications,
  ApiUnauthorizedError,
  ApiClientError,
} from '@/lib/api';
import type { ApplicationCard } from '@/types/codecs';
import { ApplicationStatusBadge } from '@/components/ui/Badge';

type RecentApplication = ApplicationCard & { readonly propertyAddress: string };

type DashboardData = {
  readonly propertyCount: number;
  readonly pendingCount: number;
  readonly recentApplications: readonly RecentApplication[];
};

// No single "landlord dashboard summary" endpoint exists on the API client —
// fetchProperties + one fetchPropertyApplications call per property is the
// only route to these numbers with the functions this migration exposes.
// See the migration report for the endpoint gap this implies.
const loadDashboardData = async (): Promise<DashboardData> => {
  const properties = await fetchProperties();
  const perProperty = await Promise.all(
    properties.map((property) => fetchPropertyApplications(property.id)),
  );
  const applications: readonly RecentApplication[] = perProperty.flatMap((cards, i) =>
    cards.map((card) => ({ ...card, propertyAddress: properties[i]?.address ?? '' })),
  );
  const recentApplications = [...applications]
    .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))
    .slice(0, 5);

  return {
    propertyCount: properties.length,
    pendingCount: applications.filter((a) => a.status === 'PENDING').length,
    recentApplications,
  };
};

const clientErrorMessage = (err: unknown): string =>
  err instanceof ApiClientError ? err.message : 'Something went wrong loading your dashboard.';

type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly err: unknown };

const attempt = async <T,>(fn: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { ok: true, value: await fn() };
  } catch (err) {
    return { ok: false, err };
  }
};

// Page is a thin shell: it only picks the loading fallback and defers the
// actual fetch to a Suspense-streamed child, which is what gives us a real
// "loading" state for a Server Component (there's no client-side spinner
// possible here — everything below is server-rendered).
export default function LandlordDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const userResult = await attempt(fetchCurrentUser);
  if (!userResult.ok) {
    if (userResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(userResult.err)} />;
  }
  if (userResult.value.role !== 'LANDLORD') redirect('/auth/signin');

  const dataResult = await attempt(loadDashboardData);
  if (!dataResult.ok) {
    if (dataResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(dataResult.err)} />;
  }
  const data = dataResult.value;

  const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });

  return (
    <main className="flex-1 p-8 bg-bg-1">
      <h1 className="mb-8 text-2xl font-semibold text-fg-1">Dashboard</h1>

      <div className="mb-8 grid grid-cols-2 gap-6">
        <div className="rounded-lg bg-surface-1 p-6 shadow-sm border border-border-1">
          <h2 className="text-sm font-medium text-fg-3 mb-2">Properties</h2>
          <p className="text-4xl font-semibold text-fg-1">{data.propertyCount}</p>
        </div>
        <div className="rounded-lg bg-surface-1 p-6 shadow-sm border border-border-1">
          <h2 className="text-sm font-medium text-fg-3 mb-2">Pending Applications</h2>
          <p className="text-4xl font-semibold text-fg-1">{data.pendingCount}</p>
        </div>
      </div>

      <div className="rounded-lg bg-surface-1 p-6 shadow-sm border border-border-1">
        <h2 className="mb-4 text-lg font-semibold text-fg-1">Recent Applications</h2>

        {data.recentApplications.length === 0 ? (
          <p className="text-fg-3">No applications yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border-1">
                  <th className="text-left px-4 py-3 text-sm font-semibold text-fg-2">Tenant</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-fg-2">Property</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-fg-2">Submitted</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-fg-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentApplications.map((app) => (
                  <tr
                    key={app.id}
                    className="border-b border-border-1 hover:bg-bg-2 transition-colors"
                  >
                    <td className="px-4 py-3 text-sm text-fg-1">{app.tenantName}</td>
                    <td className="px-4 py-3 text-sm text-fg-1">{app.propertyAddress}</td>
                    <td className="px-4 py-3 text-sm text-fg-2">
                      {dateFormatter.format(new Date(app.submittedAt))}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}

// Inline loading/error states — no shared LoadingState/ErrorState component
// exists in this codebase yet (docs/FRONTEND_ENGINEERING.md references ones
// that haven't been built), so these stay local rather than introducing new
// components/shared files outside this ticket's scope.
function DashboardSkeleton() {
  return (
    <main className="flex-1 p-8 bg-bg-1" aria-busy="true" aria-label="Loading dashboard">
      <div className="mb-8 h-8 w-40 animate-pulse rounded-md bg-bg-3" />
      <div className="mb-8 grid grid-cols-2 gap-6">
        <div className="h-24 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
        <div className="h-24 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
      </div>
      <div className="h-48 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
    </main>
  );
}

function ErrorPanel({ message }: { readonly message: string }) {
  return (
    <main className="flex-1 p-8 bg-bg-1">
      <div className="rounded-lg border border-danger bg-danger-bg p-6 text-sm text-danger" role="alert">
        {message}
      </div>
    </main>
  );
}
