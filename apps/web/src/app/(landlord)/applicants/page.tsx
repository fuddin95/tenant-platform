import { Suspense } from 'react';
import Link from 'next/link';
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

type ApplicantRow = ApplicationCard & { readonly propertyAddress: string; readonly propertyCity: string };

const clientErrorMessage = (err: unknown): string =>
  err instanceof ApiClientError ? err.message : 'Something went wrong loading your applicants.';

type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly err: unknown };

const attempt = async <T,>(fn: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { ok: true, value: await fn() };
  } catch (err) {
    return { ok: false, err };
  }
};

// The API client has no single "all applicants across my properties"
// endpoint — only fetchPropertyApplications(propertyId), scoped to one
// property at a time. This page fans out one call per property returned by
// fetchProperties and flattens the results. See the migration report.
//
// NOTE: ApplicationCard (the shape fetchPropertyApplications returns) does
// not include the tenant's email, unlike the old Prisma `include`. There is
// no client function that exposes it to a landlord, so the email column
// from the previous version is dropped rather than faked.
const loadApplicants = async (): Promise<readonly ApplicantRow[]> => {
  const properties = await fetchProperties();
  const perProperty = await Promise.all(
    properties.map((property) => fetchPropertyApplications(property.id)),
  );
  const rows = perProperty.flatMap((cards, i) =>
    cards.map((card) => ({
      ...card,
      propertyAddress: properties[i]?.address ?? '',
      propertyCity: properties[i]?.city ?? '',
    })),
  );
  return [...rows].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
};

// Page is a thin shell; the Suspense boundary gives the Server Component
// tree below a real "loading" state while the HTTP fetches are in flight.
export default function ApplicantsPage() {
  return (
    <Suspense fallback={<ApplicantsSkeleton />}>
      <ApplicantsContent />
    </Suspense>
  );
}

async function ApplicantsContent() {
  const userResult = await attempt(fetchCurrentUser);
  if (!userResult.ok) {
    if (userResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(userResult.err)} />;
  }
  if (userResult.value.role !== 'LANDLORD') redirect('/auth/signin');

  const applicantsResult = await attempt(loadApplicants);
  if (!applicantsResult.ok) {
    if (applicantsResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(applicantsResult.err)} />;
  }
  const applications = applicantsResult.value;

  const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });

  return (
    <main className="flex-1 p-8 bg-bg-1">
      <h1 className="mb-2 text-2xl font-semibold text-fg-1">Applicants</h1>
      <p className="mb-8 text-fg-3">
        {applications.length} total application{applications.length !== 1 ? 's' : ''}
      </p>

      {applications.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg bg-surface-1 p-12 border border-border-1">
          <p className="text-fg-3">No applications yet.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border-1">
          <table className="w-full">
            <thead>
              <tr className="bg-bg-2">
                <th className="text-left px-6 py-4 text-sm font-semibold text-fg-1">Tenant</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-fg-1">Property</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-fg-1">Submitted</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-fg-1">Status</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-fg-1">Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app, index) => (
                <tr
                  key={app.id}
                  className={`border-b border-border-1 hover:bg-bg-2 transition-colors ${
                    index === applications.length - 1 ? 'border-b-0' : ''
                  }`}
                >
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-fg-1">{app.tenantName}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-fg-1">{app.propertyAddress}</p>
                    <p className="text-sm text-fg-3">{app.propertyCity}</p>
                  </td>
                  <td className="px-6 py-4 text-sm text-fg-2">
                    {dateFormatter.format(new Date(app.submittedAt))}
                  </td>
                  <td className="px-6 py-4">
                    <ApplicationStatusBadge status={app.status} />
                  </td>
                  <td className="px-6 py-4">
                    <Link href={`/applications/${app.id}`} className="text-sm text-sage hover:underline">
                      View docs →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

// Inline loading/error states — see dashboard/page.tsx for why these stay
// local instead of a new components/shared file.
function ApplicantsSkeleton() {
  return (
    <main className="flex-1 p-8 bg-bg-1" aria-busy="true" aria-label="Loading applicants">
      <div className="mb-2 h-8 w-32 animate-pulse rounded-md bg-bg-3" />
      <div className="mb-8 h-4 w-24 animate-pulse rounded-md bg-bg-3" />
      <div className="h-64 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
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
