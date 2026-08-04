'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createGrant, revokeGrant, ApiClientError, ApiUnauthorizedError } from '@/lib/api'

const DOC_TYPES = [
  'GOVERNMENT_ID',
  'PROOF_OF_INCOME',
  'PAY_STUB',
  'EMPLOYMENT_LETTER',
  'REFERENCE_CONTACT',
  'CREDIT_REPORT',
] as const

const CreateGrantSchema = z.object({
  applicationId: z.string().min(1),
  allowedDocs: z
    .array(z.enum(DOC_TYPES))
    .min(1, 'Select at least one document type.'),
  expiresAt: z.string().min(1, 'Expiry date is required.'),
})

const RevokeGrantSchema = z.object({
  applicationId: z.string().min(1),
  grantId: z.string().min(1),
})

export type GrantActionState = { readonly error: string } | { readonly success: true } | null

/**
 * api.ts's typed errors already carry safe, user-facing `.message` text
 * for every 4xx (the backend's AppError classes produce it) and a fixed
 * generic string for 5xx/network/decode failures — so passing `.message`
 * straight through never leaks raw backend text. This just adds a
 * friendlier string for the 401 case, which api.ts renders as a generic
 * "request could not be completed" message that reads oddly here.
 */
const friendlyError = (err: unknown, fallback: string): string => {
  if (err instanceof ApiUnauthorizedError) return 'Not authenticated.'
  if (err instanceof ApiClientError) return err.message
  return fallback
}

/**
 * Creates a new AccessGrant scoped to one application.
 *
 * CONSTITUTION-CRITICAL: this used to write the `accessGrant` row and the
 * ACCESS_GRANTED AuditEvent directly against Prisma, after re-checking
 * application ownership itself. All of that is now the backend's job: POST
 * /applications/:applicationId/grants (apps/backend) re-verifies the
 * caller is the owning tenant and writes the audit row server-side
 * (Constitution Rule 3). This action never touches the database and never
 * writes an audit row.
 */
export async function createGrantAction(
  _prev: GrantActionState,
  formData: FormData,
): Promise<GrantActionState> {
  const parsed = CreateGrantSchema.safeParse({
    applicationId: formData.get('applicationId'),
    allowedDocs: formData.getAll('allowedDocs'),
    expiresAt: formData.get('expiresAt'),
  })
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? 'Invalid input.' }

  const { applicationId, allowedDocs, expiresAt } = parsed.data

  // Parse the date-only string (YYYY-MM-DD) as end-of-day UTC
  const expiryDate = new Date(`${expiresAt}T23:59:59Z`)
  if (isNaN(expiryDate.getTime())) return { error: 'Invalid expiry date.' }
  if (expiryDate <= new Date()) return { error: 'Expiry date must be in the future.' }

  try {
    await createGrant(applicationId, { allowedDocs, expiresAt: expiryDate.toISOString() })
  } catch (err) {
    return { error: friendlyError(err, 'Failed to grant access. Please try again.') }
  }

  revalidatePath('/profile')
  return { success: true }
}

/**
 * Revokes an AccessGrant.
 *
 * CONSTITUTION-CRITICAL (Rule 4 — revocation is immediate, absolute, and
 * backend-enforced; UI-only revocation is a bug): this used to check
 * ownership, set `revokedAt`, and write the ACCESS_REVOKED AuditEvent
 * directly against Prisma. DELETE
 * /applications/:applicationId/grants/:grantId (apps/backend) now owns all
 * of that — ownership check, setting `revokedAt` server-side, and the
 * audit write. This action never touches the database.
 */
export async function revokeGrantAction(
  _prev: GrantActionState,
  formData: FormData,
): Promise<GrantActionState> {
  const parsed = RevokeGrantSchema.safeParse({
    applicationId: formData.get('applicationId'),
    grantId: formData.get('grantId'),
  })
  if (!parsed.success) return { error: 'Invalid request.' }

  const { applicationId, grantId } = parsed.data

  try {
    await revokeGrant(applicationId, grantId)
  } catch (err) {
    return { error: friendlyError(err, 'Failed to revoke access. Please try again.') }
  }

  revalidatePath('/profile')
  return { success: true }
}
