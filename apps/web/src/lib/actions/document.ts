'use server'

import { z } from 'zod'
import { requestDocumentUploadUrl, ApiClientError, ApiUnauthorizedError } from '@/lib/api'

// ── Zod schema ────────────────────────────────────────────────────────────────

const DocumentTypeEnum = z.enum([
  'GOVERNMENT_ID',
  'PROOF_OF_INCOME',
  'PAY_STUB',
  'EMPLOYMENT_LETTER',
  'REFERENCE_CONTACT',
  'CREDIT_REPORT',
])

// api.ts's UploadUrlInput.mimeType is a 3-literal union (the only types the
// backend's upload-url endpoint accepts) — narrower than the free-form
// string this action used to accept. See migration report: the file picker
// in DocumentUploadButton also allows webp/gif, which will now fail this
// validation with a friendly error rather than silently succeeding.
const MimeTypeEnum = z.enum(['image/jpeg', 'image/png', 'application/pdf'])

const RequestUploadSchema = z.object({
  type: DocumentTypeEnum,
  fileName: z.string().min(1, 'fileName is required'),
  mimeType: MimeTypeEnum,
  sizeBytes: z.number().int().positive('sizeBytes must be positive'),
})

// Kept loose (plain strings) so the client component doesn't need to import
// the narrowed zod-inferred type — Zod re-validates and narrows below.
type RequestUploadInput = {
  readonly type: string
  readonly fileName: string
  readonly mimeType: string
  readonly sizeBytes: number
}

type UploadSuccessResult = { readonly uploadUrl: string; readonly documentId: string }
type UploadErrorResult = { readonly error: string }
type RequestUploadResult = UploadSuccessResult | UploadErrorResult

// Client-side pre-check only, to avoid a pointless round trip for an
// obviously oversized file. The backend is the authority on the real limit.
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB

// ── Server Action ─────────────────────────────────────────────────────────────

/**
 * Requests a pre-signed S3 PUT URL for a new document.
 *
 * Validates input, then delegates entirely to the backend (POST
 * /documents/upload-url): tenant/session verification, Profile
 * upsert-if-missing, Document row creation, and storage-key generation all
 * now live there. storageKey is stripped from the response at the HTTP
 * boundary (DocumentUploadUrlCodec uses `t.exact`) and never reaches this
 * function — Constitution Rule 2.
 */
export async function requestUploadAction(
  input: RequestUploadInput,
): Promise<RequestUploadResult> {
  const parsed = RequestUploadSchema.safeParse(input)
  if (!parsed.success) {
    const message = parsed.error.errors[0]?.message ?? 'Invalid input.'
    return { error: message }
  }

  if (parsed.data.sizeBytes > MAX_FILE_SIZE) {
    return { error: 'File exceeds 10 MB limit.' }
  }

  try {
    return await requestDocumentUploadUrl(parsed.data)
  } catch (err) {
    if (err instanceof ApiUnauthorizedError) return { error: 'Not authenticated.' }
    if (err instanceof ApiClientError) return { error: err.message }
    return { error: 'Failed to prepare upload. Please try again.' }
  }
}
