import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import PropertyPortfolioGrid from '@/components/landlord/PropertyPortfolioGrid';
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

/**
 * Data-fetching + auth-guard layer for the landlord portfolio screen (Layer 2,
 * docs/FRONTEND_ENGINEERING.md — "the only layer that calls server actions,
 * reads session, or holds async state"). Renders the stat strip directly
 * (it's a pure function of the fetched data, not composition), then hands
 * the property list to the presentational grid.
 */
export default async function PropertiesContainer() {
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

  // Backend returns properties in no guaranteed order; keep newest-first,
  // matching the previous Prisma `orderBy: { createdAt: 'desc' }`.
  const properties = [...propertiesResult.value].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );

  const activeCount = properties.filter((p) => p.status === 'ACTIVE').length;
  const totalApplicants = properties.reduce((sum, p) => sum + p.applicationCount, 0);

  return (
    <main className="main" style={{ flex: 1 }}>
      <div className="main-head">
        <div>
          <h1 className="serif">Your portfolio</h1>
          <p>
            {properties.length} {properties.length === 1 ? 'property' : 'properties'} ·{' '}
            {totalApplicants} total {totalApplicants === 1 ? 'applicant' : 'applicants'}
          </p>
        </div>
        <div className="main-head-actions">
          <Link href="/properties/new" className="btn btn-primary">
            <Icon name="Plus" size="sm" aria-hidden /> List a property
          </Link>
        </div>
      </div>

      {properties.length > 0 && (
        <div className="id-strip" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 28 }}>
          <div className="stat-card">
            <span className="label">Properties</span>
            <span className="value">{properties.length}</span>
          </div>
          <div className="stat-card">
            <span className="label">Currently listed</span>
            <span className="value">{activeCount}</span>
          </div>
          <div className="stat-card">
            <span className="label">Total applicants</span>
            <span className="value">{totalApplicants}</span>
          </div>
        </div>
      )}

      <PropertyPortfolioGrid properties={properties} />
    </main>
  );
}

function ErrorPanel({ message }: { readonly message: string }) {
  return (
    <main className="main" style={{ flex: 1 }}>
      <div
        role="alert"
        style={{
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-danger)',
          background: 'var(--color-danger-bg)',
          color: 'var(--color-danger)',
          padding: 20,
          fontSize: 14,
        }}
      >
        {message}
      </div>
    </main>
  );
}
