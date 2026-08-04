jest.mock('@/lib/api', () => {
  class ApiClientError extends Error {}
  class ApiUnauthorizedError extends ApiClientError {}
  class ApiForbiddenError extends ApiClientError {}
  class ApiNotFoundError extends ApiClientError {}
  class ApiValidationError extends ApiClientError {}
  return {
    createShareLink: jest.fn(),
    revokeShareLink: jest.fn(),
    ApiClientError,
    ApiUnauthorizedError,
    ApiForbiddenError,
    ApiNotFoundError,
    ApiValidationError,
  }
})

jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }))

import {
  createShareLink,
  revokeShareLink,
  ApiForbiddenError,
  ApiNotFoundError,
  ApiUnauthorizedError,
  ApiValidationError,
} from '@/lib/api'
import { createShareLinkAction, revokeShareLinkAction } from '../shareLink'

const mockCreate = jest.mocked(createShareLink)
const mockRevoke = jest.mocked(revokeShareLink)

const futureDay = (): string =>
  new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10)

function createFormData(overrides: Record<string, string | readonly string[]> = {}): FormData {
  const fd = new FormData()
  fd.append('recipientEmail', (overrides.recipientEmail as string) ?? 'landlord@example.com')
  fd.append('recipientName', (overrides.recipientName as string) ?? 'Sam Chen')
  fd.append('relation', (overrides.relation as string) ?? 'Prospective landlord')
  fd.append('expiresAt', (overrides.expiresAt as string) ?? futureDay())
  const facts = (overrides.allowedFacts as readonly string[]) ?? ['IDENTITY']
  facts.forEach((f) => fd.append('allowedFacts', f))
  return fd
}

describe('createShareLinkAction', () => {
  beforeEach(() => jest.clearAllMocks())

  it('delegates to the backend and returns the one-time link', async () => {
    mockCreate.mockResolvedValue({ id: 'link-1', token: 'raw-token-abc' })

    const result = await createShareLinkAction(null, createFormData())

    expect(result).toEqual({ success: true, link: '/v/raw-token-abc' })
  })

  // Identity comes from the auth cookie server-side; the client must never
  // assert a tenantId (Rule 1).
  it('never sends a tenantId', async () => {
    mockCreate.mockResolvedValue({ id: 'link-1', token: 'raw-token-abc' })

    await createShareLinkAction(null, createFormData())

    const sent = mockCreate.mock.calls[0]?.[0]
    expect(sent).not.toHaveProperty('tenantId')
  })

  it('rejects an empty fact selection before calling the backend', async () => {
    const result = await createShareLinkAction(null, createFormData({ allowedFacts: [] }))

    expect(result).toEqual({ error: 'Select at least one fact category.' })
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('rejects an invalid email before calling the backend', async () => {
    const result = await createShareLinkAction(null, createFormData({ recipientEmail: 'nope' }))

    expect(result).toEqual({ error: 'Invalid email address.' })
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('maps an unauthorized backend error to a friendly message', async () => {
    mockCreate.mockRejectedValue(new ApiUnauthorizedError('unauthorized'))

    await expect(createShareLinkAction(null, createFormData())).resolves.toEqual({
      error: 'Not authenticated.',
    })
  })

  it('never leaks raw backend error text on an unexpected failure', async () => {
    mockCreate.mockRejectedValue(
      new Error('duplicate key value violates unique constraint "share_link_token_hash_key"'),
    )

    const result = await createShareLinkAction(null, createFormData())

    expect(result).toEqual({ error: 'Could not create the share link. Please try again.' })
    expect(JSON.stringify(result)).not.toContain('constraint')
  })
})

describe('revokeShareLinkAction', () => {
  beforeEach(() => jest.clearAllMocks())

  it('delegates revocation to the backend (Rule 4)', async () => {
    mockRevoke.mockResolvedValue(undefined)
    const fd = new FormData()
    fd.append('id', 'link-1')

    await expect(revokeShareLinkAction(null, fd)).resolves.toEqual({ success: true })
    expect(mockRevoke).toHaveBeenCalledWith('link-1')
  })

  it('surfaces a forbidden revocation as access denied (Rule 1)', async () => {
    mockRevoke.mockRejectedValue(new ApiForbiddenError('forbidden'))
    const fd = new FormData()
    fd.append('id', 'someone-elses-link')

    await expect(revokeShareLinkAction(null, fd)).resolves.toEqual({ error: 'Access denied.' })
  })

  it('surfaces a missing link as not found', async () => {
    mockRevoke.mockRejectedValue(new ApiNotFoundError('missing'))
    const fd = new FormData()
    fd.append('id', 'nope')

    await expect(revokeShareLinkAction(null, fd)).resolves.toEqual({
      error: 'Share link not found.',
    })
  })

  it('passes through the backend validation message for an already-revoked link', async () => {
    mockRevoke.mockRejectedValue(new ApiValidationError('Share link already revoked', 400))
    const fd = new FormData()
    fd.append('id', 'link-1')

    await expect(revokeShareLinkAction(null, fd)).resolves.toEqual({
      error: 'Share link already revoked',
    })
  })
})
