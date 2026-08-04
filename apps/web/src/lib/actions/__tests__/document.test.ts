/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-assignment */
import { requestUploadAction } from '../document'

// This action no longer touches Prisma, S3, or crypto directly — it
// validates input and delegates to POST /documents/upload-url via the
// typed client. Profile upsert, Document row creation, and storage-key
// generation now happen entirely backend-side (Constitution Rule 2:
// storageKey never reaches this function — DocumentUploadUrlCodec strips
// it at the HTTP boundary before it's even decoded here).
import type * as ApiModule from '@/lib/api'

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual<typeof ApiModule>('@/lib/api')
  return {
    ...actual,
    requestDocumentUploadUrl: jest.fn(),
  }
})

import { requestDocumentUploadUrl, ApiForbiddenError, ApiUnauthorizedError, ApiValidationError } from '@/lib/api'

const mockRequestDocumentUploadUrl = jest.mocked(requestDocumentUploadUrl)

const validInput = {
  type: 'GOVERNMENT_ID' as const,
  fileName: 'id.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 1024 * 1024,
}

describe('requestUploadAction', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockRequestDocumentUploadUrl.mockResolvedValue({ uploadUrl: 'https://s3.example.com/presigned', documentId: 'doc-xyz' })
  })

  it('returns { error } when the backend returns 401 (unauthenticated)', async () => {
    mockRequestDocumentUploadUrl.mockRejectedValue(new ApiUnauthorizedError('unauthenticated'))
    const result = await requestUploadAction(validInput)
    expect(result).toEqual({ error: 'Not authenticated.' })
  })

  it('returns { error } when the backend returns 403 (wrong role)', async () => {
    mockRequestDocumentUploadUrl.mockRejectedValue(new ApiForbiddenError('Only tenants can upload documents.'))
    const result = await requestUploadAction(validInput)
    expect(result).toEqual({ error: 'Only tenants can upload documents.' })
  })

  it('returns { error } when file exceeds 10 MB (client-side pre-check, never calls the backend)', async () => {
    const result = await requestUploadAction({ ...validInput, sizeBytes: 10 * 1024 * 1024 + 1 })
    expect(result).toEqual({ error: 'File exceeds 10 MB limit.' })
    expect(mockRequestDocumentUploadUrl).not.toHaveBeenCalled()
  })

  it('returns { uploadUrl, documentId } on happy path', async () => {
    const result = await requestUploadAction(validInput)
    expect(result).toEqual({ uploadUrl: 'https://s3.example.com/presigned', documentId: 'doc-xyz' })
  })

  it('never includes storageKey in the return value', async () => {
    const result = await requestUploadAction(validInput)
    expect(result).not.toHaveProperty('storageKey')
  })

  it('returns { error } when input fails Zod validation, without calling the backend', async () => {
    const result = await requestUploadAction({ type: 'INVALID_TYPE', fileName: '', mimeType: '', sizeBytes: -1 })
    expect(result).toHaveProperty('error')
    expect(mockRequestDocumentUploadUrl).not.toHaveBeenCalled()
  })

  it('rejects a mimeType the backend does not accept (e.g. image/webp), without calling the backend', async () => {
    const result = await requestUploadAction({ ...validInput, mimeType: 'image/webp' })
    expect(result).toHaveProperty('error')
    expect(mockRequestDocumentUploadUrl).not.toHaveBeenCalled()
  })

  it('surfaces the backend validation message on a 400/422', async () => {
    mockRequestDocumentUploadUrl.mockRejectedValue(new ApiValidationError('File exceeds the allowed size.', 422))
    const result = await requestUploadAction(validInput)
    expect(result).toEqual({ error: 'File exceeds the allowed size.' })
  })

  it('calls requestDocumentUploadUrl with the validated payload', async () => {
    await requestUploadAction(validInput)
    expect(mockRequestDocumentUploadUrl).toHaveBeenCalledWith({
      type: 'GOVERNMENT_ID',
      fileName: 'id.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024 * 1024,
    })
  })
})
