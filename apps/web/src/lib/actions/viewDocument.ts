'use server'

import {
  fetchDocumentViewUrl,
  ApiForbiddenError,
  ApiNotFoundError,
  ApiUnauthorizedError,
} from '@/lib/api'

/**
 * Returns a pre-signed, time-limited URL for viewing a tenant document.
 *
 * CONSTITUTION-CRITICAL: this used to run the grant/ownership guard and
 * write the DOCUMENT_VIEWED AuditEvent directly against Prisma. That logic
 * is deleted, not ported. The backend's GET /documents/:documentId/url
 * handler (apps/backend) now re-verifies the requesting landlord owns the
 * property, the grant is active and unexpired, the document type is in the
 * grant's allowedDocs, and writes the DOCUMENT_VIEWED AuditEvent — all
 * before responding. Rule 3 ("no event = no access") and Rule 2 (raw S3
 * keys never reach the client — DocumentViewUrlCodec only carries `url`
 * and `expiresAt`) are guaranteed there, not here. Do not reintroduce a
 * client-side guard or audit write in this file.
 *
 * Every failure — unauthenticated, wrong role, ownership mismatch, grant
 * revoked/expired, document type not covered by the grant, grant/document
 * not found — collapses to the same generic "Access denied" message, same
 * as the previous implementation. This is intentional: distinguishing the
 * reasons in the UI would leak information about a grant's state to a
 * caller who isn't entitled to see it.
 */
export async function getDocumentViewUrlAction(
  documentId: string,
  grantId: string,
): Promise<{ readonly url: string } | { readonly error: string }> {
  try {
    const { url } = await fetchDocumentViewUrl(documentId, grantId)
    return { url }
  } catch (err) {
    if (
      err instanceof ApiUnauthorizedError ||
      err instanceof ApiForbiddenError ||
      err instanceof ApiNotFoundError
    ) {
      return { error: 'Access denied' }
    }
    // Network/server/decode failure — not a permission problem, so say so
    // rather than implying the grant was denied.
    return { error: 'Could not load document. Please try again.' }
  }
}
