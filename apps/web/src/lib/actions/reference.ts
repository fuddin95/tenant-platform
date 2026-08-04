'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { addProfileReference, ApiClientError, ApiUnauthorizedError } from '@/lib/api'

const AddReferenceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  relationship: z.string().min(1, 'Relationship is required'),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().optional(),
})

export type AddReferenceState = { readonly error: string } | { readonly success: true } | null

/**
 * Adds a reference to the caller's own Profile.
 *
 * POST /profile/references (apps/backend) derives the tenant — and their
 * Profile — from the session; it does not take a profileId. ProfileForm
 * still submits a `profileId` hidden field (used client-side to gate
 * rendering before a Profile exists), which is simply not read here.
 * Ownership can no longer be spoofed via that field the way a raw Prisma
 * `where: { id: profileId }` lookup could be misused — the backend is the
 * sole authority on whose Profile this reference attaches to.
 */
export async function addReferenceAction(
  _prev: AddReferenceState,
  formData: FormData,
): Promise<AddReferenceState> {
  const rawEmail = formData.get('email')
  const rawPhone = formData.get('phone')

  const parsed = AddReferenceSchema.safeParse({
    name: formData.get('name'),
    relationship: formData.get('relationship'),
    email: rawEmail && rawEmail !== '' ? rawEmail : undefined,
    phone: rawPhone && rawPhone !== '' ? rawPhone : undefined,
  })

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? 'Invalid input.' }
  }

  try {
    await addProfileReference(parsed.data)
  } catch (err) {
    if (err instanceof ApiUnauthorizedError) return { error: 'Not authenticated.' }
    if (err instanceof ApiClientError) return { error: err.message }
    return { error: 'Failed to add reference. Please try again.' }
  }

  revalidatePath('/profile')
  return { success: true }
}
