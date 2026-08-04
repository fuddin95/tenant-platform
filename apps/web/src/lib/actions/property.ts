'use server'

import { z } from 'zod'
import { redirect } from 'next/navigation'
import { createProperty, ApiUnauthorizedError, ApiClientError } from '@/lib/api'

const CreatePropertySchema = z.object({
  address: z.string().min(1),
  city: z.string().min(1),
  unitNumber: z.string().optional(),
  bedrooms: z.coerce.number().int().min(0).max(20),
  rent: z.coerce.number().positive(),
  status: z.enum(['ACTIVE', 'FILLED', 'INACTIVE']),
})

export async function createPropertyAction(
  _prev: { readonly error: string } | null,
  formData: FormData
): Promise<{ readonly error: string } | null> {
  const parsed = CreatePropertySchema.safeParse({
    address: formData.get('address'),
    city: formData.get('city'),
    unitNumber: formData.get('unitNumber') || undefined,
    bedrooms: formData.get('bedrooms'),
    rent: formData.get('rent'),
    status: formData.get('status'),
  })

  if (!parsed.success) return { error: 'Please check all fields and try again.' }

  const { address, city, unitNumber, bedrooms, rent } = parsed.data
  // `status` is intentionally unused here: CreatePropertyInput (the API
  // client's create payload) has no status field — the backend always
  // creates a property as ACTIVE. The form still collects it for a future
  // edit flow, but create ignores it to match the client's typed input.
  // Landlord identity and ownership are established server-side from the
  // auth cookie (see apps/backend withLandlordAuth) — this action no longer
  // reads or forwards a landlordId itself.

  try {
    await createProperty({
      address,
      city,
      unitNumber,
      bedrooms,
      rent,
      // The form does not collect required document types yet — an empty
      // list matches the previous Prisma behaviour, which created
      // properties with no explicit requiredDocs when the field was
      // omitted from the `create` call.
      requiredDocs: [],
    })
  } catch (err) {
    if (err instanceof ApiUnauthorizedError) redirect('/auth/signin')
    // ApiClientError subclasses carry safe, user-facing messages for 4xx
    // responses (see apps/web/src/lib/api.ts); 5xx/network/decode errors
    // already fall back to a fixed generic message there.
    if (err instanceof ApiClientError) return { error: err.message }
    return { error: 'Failed to create property. Please try again.' }
  }

  redirect('/properties')
}
