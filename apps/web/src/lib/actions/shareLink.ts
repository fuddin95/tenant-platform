'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import {
  createShareLink,
  revokeShareLink,
  ApiForbiddenError,
  ApiNotFoundError,
  ApiUnauthorizedError,
  ApiValidationError,
} from '@/lib/api'

const FactCategoryEnum = z.enum([
  'IDENTITY',
  'INCOME',
  'RENTAL_HISTORY',
  'REFERENCES',
  'CREDIT',
])

const CreateShareLinkSchema = z.object({
  recipientEmail: z.string().email('Invalid email address.'),
  recipientName:  z.string().min(1, 'Recipient name is required.').max(200),
  relation:       z.string().min(1, 'Relation is required.').max(100),
  allowedFacts:   z.array(FactCategoryEnum).min(1, 'Select at least one fact category.'),
  expiresAt:      z.string().min(1, 'Expiry date is required.'),
})

const RevokeShareLinkSchema = z.object({
  id: z.string().min(1),
})

export type CreateShareLinkState =
  | { readonly error: string }
  | { readonly success: true; readonly link: string }
  | null

export type RevokeShareLinkState =
  | { readonly error: string }
  | { readonly success: true }
  | null

/** Never surface raw backend text to the user (CLAUDE.md). */
const messageFor = (err: unknown, fallback: string): string => {
  if (err instanceof ApiUnauthorizedError) return 'Not authenticated.'
  if (err instanceof ApiForbiddenError) return 'Access denied.'
  if (err instanceof ApiNotFoundError) return 'Share link not found.'
  // ApiValidationError carries the backend's own sanitised message.
  if (err instanceof ApiValidationError) return err.message
  return fallback
}

export async function createShareLinkAction(
  _prev: CreateShareLinkState,
  formData: FormData,
): Promise<CreateShareLinkState> {
  const parsed = CreateShareLinkSchema.safeParse({
    recipientEmail: formData.get('recipientEmail'),
    recipientName:  formData.get('recipientName'),
    relation:       formData.get('relation'),
    allowedFacts:   formData.getAll('allowedFacts'),
    expiresAt:      formData.get('expiresAt'),
  })
  if (!parsed.success) return { error: parsed.error.errors[0]?.message ?? 'Invalid input.' }

  const { expiresAt, ...rest } = parsed.data

  // End-of-day UTC, matching the previous behaviour. The backend re-checks that
  // the result is in the future (Rule 8) — this is a UX nicety, not the guard.
  const expiryDate = new Date(`${expiresAt}T23:59:59Z`)
  if (Number.isNaN(expiryDate.getTime())) return { error: 'Invalid expiry date.' }

  try {
    // Tenant identity comes from the auth cookie server-side, so the client
    // never asserts a tenantId. Role enforcement is the backend's job.
    const { token } = await createShareLink({ ...rest, expiresAt: expiryDate.toISOString() })
    revalidatePath('/profile')
    // The raw token exists only in this response — only its SHA-256 digest is
    // persisted, so this is the one and only chance to surface the link.
    return { success: true, link: `/v/${token}` }
  } catch (err: unknown) {
    return { error: messageFor(err, 'Could not create the share link. Please try again.') }
  }
}

export async function revokeShareLinkAction(
  _prev: RevokeShareLinkState,
  formData: FormData,
): Promise<RevokeShareLinkState> {
  const parsed = RevokeShareLinkSchema.safeParse({ id: formData.get('id') })
  if (!parsed.success) return { error: 'Invalid request.' }

  try {
    // Ownership and already-revoked checks are backend-enforced (Rules 1 + 4).
    await revokeShareLink(parsed.data.id)
    revalidatePath('/profile')
    return { success: true }
  } catch (err: unknown) {
    return { error: messageFor(err, 'Could not revoke the share link. Please try again.') }
  }
}
