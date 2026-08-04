import DocumentViewButton from './DocumentViewButton'
import { Suspense } from 'react'
import { redirect, notFound } from 'next/navigation'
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
} from '@/lib/api'
import { ApplicationStatusBadge } from '@/components/ui/Badge'

const DOC_LABELS: Record<string, string> = {
  GOVERNMENT_ID: 'Government ID',
  PROOF_OF_INCOME: 'Proof of Income',
  PAY_STUB: 'Pay Stub',
  EMPLOYMENT_LETTER: 'Employment Letter',
  REFERENCE_CONTACT: 'Reference Contact',
  CREDIT_REPORT: 'Credit Report',
}

const clientErrorMessage = (err: unknown): string =>
  err instanceof ApiClientError ? err.message : 'Something went wrong loading this applicant.'

type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly err: unknown }

const attempt = async <T,>(fn: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { ok: true, value: await fn() }
  } catch (err) {
    return { ok: false, err }
  }
}

type Props = {
  readonly params: Promise<{ readonly applicationId: string }>
}

// Page is a thin shell; the Suspense boundary gives the Server Component
// tree below a real "loading" state while the HTTP fetches are in flight.
export default function ApplicationDocumentsPage({ params }: Props) {
  return (
    <Suspense fallback={<ApplicationSkeleton />}>
      <ApplicationContent params={params} />
    </Suspense>
  )
}

async function ApplicationContent({ params }: Props) {
  const { applicationId } = await params

  const userResult = await attempt(fetchCurrentUser)
  if (!userResult.ok) {
    if (userResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin')
    return <ErrorPanel message={clientErrorMessage(userResult.err)} />
  }
  if (userResult.value.role !== 'LANDLORD') redirect('/auth/signin')

  // A 403 here means "this application belongs to another landlord" — it
  // must render identically to a 404 so we never confirm to the caller that
  // the applicationId exists at all (ticket requirement / Constitution
  // rule 1, tenants own their data).
  const applicationResult = await attempt(() => fetchApplicationById(applicationId))
  if (!applicationResult.ok) {
    if (applicationResult.err instanceof ApiNotFoundError || applicationResult.err instanceof ApiForbiddenError) {
      notFound()
    }
    if (applicationResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin')
    return <ErrorPanel message={clientErrorMessage(applicationResult.err)} />
  }
  const application = applicationResult.value

  // ApplicationDetail (from fetchApplicationById) only carries
  // id/tenantId/propertyId/submittedAt/updatedAt/status — no tenant name,
  // no document list, no grant. fetchPropertyApplications for the same
  // property returns ApplicationCard rows (tenantName, profileCompletion,
  // missingDocs) that we can match by id for a richer header; property
  // address/city comes from fetchPropertyById. See the migration report for
  // the endpoint gap this works around (and can't fully close): there is no
  // client function exposing an applicant's individual documents or their
  // access grant to a landlord, so per-document review (previously via
  // DocumentViewButton) is not available from this page anymore.
  const detailsResult = await attempt(() =>
    Promise.all([
      fetchPropertyById(application.propertyId),
      fetchPropertyApplications(application.propertyId),
      // Only reachable with a live grant. The backend re-runs the full guard
      // chain, so a revoked or expired grant yields 403 rather than documents.
      application.grant ? fetchGrantDocuments(application.grant.id) : Promise.resolve([]),
    ]),
  )
  if (!detailsResult.ok) {
    if (detailsResult.err instanceof ApiNotFoundError || detailsResult.err instanceof ApiForbiddenError) {
      notFound()
    }
    if (detailsResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin')
    return <ErrorPanel message={clientErrorMessage(detailsResult.err)} />
  }
  const [property, applicationCards, sharedDocuments] = detailsResult.value

  const card = applicationCards.find((c) => c.id === applicationId)
  const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' })

  return (
    <main className="flex-1 p-8 bg-bg-1">
      <a href="/applicants" className="mb-6 inline-flex items-center gap-1 text-sm text-fg-3 hover:text-fg-1">
        ← Back to applicants
      </a>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-fg-1">{card?.tenantName ?? 'Applicant'}</h1>
        <p className="mt-1 text-sm text-fg-3">
          Applied for {property.address}, {property.city}
        </p>
        <p className="mt-1 text-sm text-fg-3">
          Submitted {dateFormatter.format(new Date(application.submittedAt))}
        </p>
      </div>

      {application.status && (
        <div className="mb-8 flex items-center justify-between rounded-lg border border-border-1 bg-surface-1 p-5">
          <h2 className="text-sm font-semibold text-fg-1">Application status</h2>
          <ApplicationStatusBadge status={application.status} />
        </div>
      )}

      <div>
        <h2 className="mb-4 text-lg font-semibold text-fg-1">Documents</h2>
        {card ? (
          card.missingDocs.length === 0 ? (
            <p className="text-sm text-fg-2">
              All required documents have been submitted ({card.profileCompletion}% complete).
            </p>
          ) : (
            <div>
              <p className="mb-2 text-sm text-fg-2">
                Profile {card.profileCompletion}% complete. Missing:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {card.missingDocs.map((doc) => (
                  <span key={doc} className="rounded-full bg-bg-2 px-2.5 py-0.5 text-xs text-fg-2">
                    {DOC_LABELS[doc] ?? doc}
                  </span>
                ))}
              </div>
            </div>
          )
        ) : (
          <p className="text-sm text-fg-2">Document status is unavailable.</p>
        )}
        <div className="mt-6">
          {/* hoisted so narrowing survives into the map callback below */}
          {(() => {
            const grant = application.grant
            return grant === null ? (
            <p className="text-sm text-fg-2">
              This applicant has revoked access, so their documents can no longer be opened.
            </p>
          ) : sharedDocuments.length === 0 ? (
            <p className="text-sm text-fg-2">No documents have been shared yet.</p>
          ) : (
            <ul className="divide-y divide-border-1 rounded-lg border border-border-1 bg-surface-1">
              {sharedDocuments.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm text-fg-1">{doc.fileName}</p>
                    <p className="text-xs text-fg-3">{DOC_LABELS[doc.type] ?? doc.type}</p>
                  </div>
                  <DocumentViewButton
                    documentId={doc.id}
                    grantId={grant.id}
                    fileName={doc.fileName}
                  />
                </li>
              ))}
            </ul>
            )
          })()}
          {application.grant !== null && (
            <p className="mt-3 text-xs text-fg-3">
              Access expires {new Date(application.grant.expiresAt).toLocaleDateString('en-CA')}.
              Opening a document is recorded in the applicant&apos;s audit trail.
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

// Inline loading/error states — see dashboard/page.tsx for why these stay
// local instead of a new components/shared file.
function ApplicationSkeleton() {
  return (
    <main className="flex-1 p-8 bg-bg-1" aria-busy="true" aria-label="Loading applicant">
      <div className="mb-6 h-4 w-32 animate-pulse rounded-md bg-bg-3" />
      <div className="mb-6 h-8 w-56 animate-pulse rounded-md bg-bg-3" />
      <div className="mb-8 h-20 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
      <div className="h-32 animate-pulse rounded-lg border border-border-1 bg-surface-1" />
    </main>
  )
}

function ErrorPanel({ message }: { readonly message: string }) {
  return (
    <main className="flex-1 p-8 bg-bg-1">
      <div className="rounded-lg border border-danger bg-danger-bg p-6 text-sm text-danger" role="alert">
        {message}
      </div>
    </main>
  )
}
