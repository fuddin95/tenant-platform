'use server'

import { z } from 'zod'
import { redirect } from 'next/navigation'
import {
  fetchCurrentUser,
  fetchPublicPropertyByApplySlug,
  submitApplication,
  ApiClientError,
  ApiConflictError,
  ApiUnauthorizedError,
} from '@/lib/api'

const SubmitSchema = z.object({
  applySlug: z.string().min(1),
})

/**
 * Submits a tenant's application for a property.
 *
 * POST /applications (apps/backend) takes `applySlug` (not a raw
 * propertyId — the public apply flow never sees a Property's internal id)
 * plus `allowedDocs`/`requiredDocs`/`consentGiven`. This action looks up
 * the property's `requiredDocs` via the same public endpoint the apply
 * page already uses, and shares exactly those doc types at submission
 * time (initial disclosure = what the listing asked for). `consentGiven`
 * is `true` here because reaching this action means the tenant clicked
 * "Confirm application" on the consent-worded confirmation screen
 * (apps/web/src/app/apply/[slug]/submit/page.tsx).
 *
 * Duplicate submission now surfaces as the backend's 409
 * (ApiConflictError) instead of a Prisma unique-constraint error string.
 */
export async function submitApplicationAction(
  _prev: { readonly error: string } | null,
  formData: FormData,
): Promise<{ readonly error: string } | null> {
  const user = await fetchCurrentUser().catch((err: unknown) => {
    if (err instanceof ApiUnauthorizedError) redirect('/auth/signin')
    throw err
  })
  if (user.role !== 'TENANT') return { error: 'Only tenants can apply.' }

  const parsed = SubmitSchema.safeParse({ applySlug: formData.get('applySlug') })
  if (!parsed.success) return { error: 'Invalid request.' }

  const { applySlug } = parsed.data

  try {
    const property = await fetchPublicPropertyByApplySlug(applySlug)
    await submitApplication({
      applySlug,
      allowedDocs: property.requiredDocs,
      requiredDocs: property.requiredDocs,
      consentGiven: true,
    })
  } catch (err) {
    if (err instanceof ApiConflictError) {
      return { error: 'You have already applied for this property.' }
    }
    if (err instanceof ApiClientError) return { error: err.message }
    return { error: 'Failed to submit application. Please try again.' }
  }

  redirect('/profile')
}
