import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import {
  fetchCurrentUser,
  fetchApplicationById,
  fetchPropertyById,
  fetchPropertyApplications,
  fetchGrantDocuments,
  ApiUnauthorizedError,
  ApiForbiddenError,
  ApiNotFoundError,
  ApiClientError,
} from '@/lib/api';
import { Icon } from '@/components/ui/Icon';
import ApplicantProfileHeader from '@/components/landlord/ApplicantProfileHeader';
import DocumentsFactCard from '@/components/landlord/DocumentsFactCard';
import AccessFactCard from '@/components/landlord/AccessFactCard';
import { DOCUMENT_TYPE_LABELS } from '@/components/landlord/documentLabels';

export type ApplicationDetailContainerProps = {
  readonly applicationId: string;
};

const clientErrorMessage = (err: unknown): string =>
  err instanceof ApiClientError ? err.message : 'Something went wrong loading this applicant.';

type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly err: unknown };

const attempt = async <T,>(fn: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { ok: true, value: await fn() };
  } catch (err) {
    return { ok: false, err };
  }
};

/**
 * Landlord's view of a single applicant (TICKET-046) — the most
 * constitution-sensitive screen in the app. See DocumentsFactCard and
 * AccessFactCard for how Rules 2/3/4/5 are upheld; this container only does
 * data-fetching, auth, and composition (Layer 2).
 *
 * Tenant email is deliberately not fetched or rendered anywhere on this
 * screen — LandlordApplicationCard/ApplicationCard don't carry it
 * (TEN-035 Gap 4 is an open product decision, not something to route around
 * here).
 */
export default async function ApplicationDetailContainer({ applicationId }: ApplicationDetailContainerProps) {
  const userResult = await attempt(fetchCurrentUser);
  if (!userResult.ok) {
    if (userResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(userResult.err)} />;
  }
  if (userResult.value.role !== 'LANDLORD') redirect('/auth/signin');

  // A 403 here means "this application belongs to another landlord" — it
  // must render identically to a 404 so we never confirm to the caller that
  // the applicationId exists at all (Constitution Rule 1).
  const applicationResult = await attempt(() => fetchApplicationById(applicationId));
  if (!applicationResult.ok) {
    if (applicationResult.err instanceof ApiNotFoundError || applicationResult.err instanceof ApiForbiddenError) {
      notFound();
    }
    if (applicationResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(applicationResult.err)} />;
  }
  const application = applicationResult.value;

  const detailsResult = await attempt(() =>
    Promise.all([
      fetchPropertyById(application.propertyId),
      fetchPropertyApplications(application.propertyId),
      // Only reachable with a live grant. The backend re-runs the full guard
      // chain, so a revoked/expired grant yields 403 rather than documents.
      application.grant ? fetchGrantDocuments(application.grant.id) : Promise.resolve([]),
    ]),
  );
  if (!detailsResult.ok) {
    if (detailsResult.err instanceof ApiNotFoundError || detailsResult.err instanceof ApiForbiddenError) {
      notFound();
    }
    if (detailsResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(detailsResult.err)} />;
  }
  const [property, applicationCards, sharedDocuments] = detailsResult.value;
  const card = applicationCards.find((c) => c.id === applicationId);

  return (
    <main className="main" style={{ flex: 1 }}>
      <Link
        href="/applicants"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: 'var(--fg-3)', textDecoration: 'none', marginBottom: 20 }}
      >
        <Icon name="ArrowLeft" size="sm" aria-hidden /> Back to applicants
      </Link>

      <ApplicantProfileHeader
        tenantName={card?.tenantName ?? 'Applicant'}
        propertyAddress={property.address}
        propertyCity={property.city}
        submittedAt={application.submittedAt}
        status={application.status}
      />

      {card && card.missingDocs.length > 0 && (
        <div className="banner">
          <Icon name="AlertTriangle" size="sm" aria-hidden />
          <span className="grow">
            Profile {card.profileCompletion}% complete. Missing:{' '}
            {card.missingDocs.map((doc) => DOCUMENT_TYPE_LABELS[doc]).join(', ')}.
          </span>
        </div>
      )}

      <div className="lv-grid">
        <AccessFactCard grant={application.grant} />
        <DocumentsFactCard grant={application.grant} documents={sharedDocuments} />
      </div>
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
