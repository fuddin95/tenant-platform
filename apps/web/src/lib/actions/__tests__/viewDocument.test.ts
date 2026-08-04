/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-assignment */
import { getDocumentViewUrlAction } from '../viewDocument'

// CONSTITUTION-CRITICAL: this action must not talk to Prisma or write an
// AuditEvent itself — that guarantee now lives entirely in the backend's
// GET /documents/:documentId/url handler, reached only through the typed
// client. Mocking `@/lib/api` (not `@rental-trust/database`) is the point
// of this test file: if viewDocument.ts ever imports `db` again, these
// tests give no path for that import to succeed, and TypeScript/webpack
// would fail the build long before that — there's no db mock to fall back
// on here, unlike the old test file.
import type * as ApiModule from '@/lib/api'

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual<typeof ApiModule>('@/lib/api')
  return {
    ...actual,
    fetchDocumentViewUrl: jest.fn(),
  }
})

import { fetchDocumentViewUrl, ApiForbiddenError, ApiNotFoundError, ApiServerError, ApiUnauthorizedError } from '@/lib/api'

const mockFetchDocumentViewUrl = jest.mocked(fetchDocumentViewUrl)

describe('getDocumentViewUrlAction', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns { url } on happy path, decoded from the backend response', async () => {
    mockFetchDocumentViewUrl.mockResolvedValue({
      url: 'https://s3.example.com/presigned?token=abc',
      expiresAt: '2099-01-01T00:00:00.000Z',
    })

    const result = await getDocumentViewUrlAction('doc-123', 'grant-456')

    expect(result).toEqual({ url: 'https://s3.example.com/presigned?token=abc' })
  })

  it('calls the typed client with documentId and grantId — never touches storageKey', async () => {
    mockFetchDocumentViewUrl.mockResolvedValue({
      url: 'https://s3.example.com/presigned?token=abc',
      expiresAt: '2099-01-01T00:00:00.000Z',
    })

    const result = await getDocumentViewUrlAction('doc-123', 'grant-456')

    expect(mockFetchDocumentViewUrl).toHaveBeenCalledWith('doc-123', 'grant-456')
    expect(result).not.toHaveProperty('storageKey')
  })

  it('returns { error: "Access denied" } when the backend returns 401 (unauthenticated)', async () => {
    mockFetchDocumentViewUrl.mockRejectedValue(new ApiUnauthorizedError('unauthenticated'))
    const result = await getDocumentViewUrlAction('doc-123', 'grant-456')
    expect(result).toEqual({ error: 'Access denied' })
  })

  it('returns { error: "Access denied" } when the backend returns 403 (wrong role / ownership mismatch)', async () => {
    mockFetchDocumentViewUrl.mockRejectedValue(new ApiForbiddenError('forbidden'))
    const result = await getDocumentViewUrlAction('doc-123', 'grant-456')
    expect(result).toEqual({ error: 'Access denied' })
  })

  it('returns { error: "Access denied" } when the backend returns 404 (document/grant not found)', async () => {
    mockFetchDocumentViewUrl.mockRejectedValue(new ApiNotFoundError('not found'))
    const result = await getDocumentViewUrlAction('doc-123', 'grant-456')
    expect(result).toEqual({ error: 'Access denied' })
  })

  it('collapses every permission-related failure to the same generic message (no info leakage about why access was denied)', async () => {
    mockFetchDocumentViewUrl.mockRejectedValue(new ApiForbiddenError('grant revoked'))
    const forbiddenResult = await getDocumentViewUrlAction('doc-123', 'grant-456')

    mockFetchDocumentViewUrl.mockRejectedValue(new ApiNotFoundError('grant expired'))
    const notFoundResult = await getDocumentViewUrlAction('doc-123', 'grant-456')

    expect(forbiddenResult).toEqual(notFoundResult)
    expect(forbiddenResult).toEqual({ error: 'Access denied' })
  })

  it('returns a distinct, non-"Access denied" message on a server/network failure', async () => {
    mockFetchDocumentViewUrl.mockRejectedValue(new ApiServerError('Something went wrong on our end. Please try again.', 500))
    const result = await getDocumentViewUrlAction('doc-123', 'grant-456')
    expect(result).toEqual({ error: 'Could not load document. Please try again.' })
  })
})
