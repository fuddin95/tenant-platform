jest.mock('@/lib/api', () => ({
  validateShareToken: jest.fn(),
}))

import { validateShareToken as validateViaApi } from '@/lib/api'
import { validateShareToken } from '../[token]/validateToken'

const mockValidate = jest.mocked(validateViaApi)

const validPayload = {
  status: 'valid' as const,
  shareLink: {
    id: 'link-1',
    recipientName: 'Sam Chen',
    recipientEmail: 'landlord@example.com',
    allowedFacts: ['IDENTITY' as const],
    expiresAt: '2099-01-01T00:00:00.000Z',
    viewedAt: null,
  },
}

describe('validateShareToken', () => {
  beforeEach(() => jest.clearAllMocks())

  it('forwards the token and client ip to the backend', async () => {
    mockValidate.mockResolvedValue(validPayload)

    await validateShareToken('raw-token', '203.0.113.7')

    expect(mockValidate).toHaveBeenCalledWith('raw-token', '203.0.113.7')
  })

  it('parses wire dates into Date objects', async () => {
    mockValidate.mockResolvedValue(validPayload)

    const result = await validateShareToken('raw-token', '1.2.3.4')

    expect(result.status).toBe('valid')
    if (result.status !== 'valid') throw new Error('expected valid')
    expect(result.shareLink.expiresAt).toBeInstanceOf(Date)
    expect(result.shareLink.viewedAt).toBeNull()
  })

  it('parses viewedAt when the link has already been opened', async () => {
    mockValidate.mockResolvedValue({
      ...validPayload,
      shareLink: { ...validPayload.shareLink, viewedAt: '2026-05-01T10:00:00.000Z' },
    })

    const result = await validateShareToken('raw-token', '1.2.3.4')

    if (result.status !== 'valid') throw new Error('expected valid')
    expect(result.shareLink.viewedAt).toBeInstanceOf(Date)
  })

  it.each(['not_found', 'revoked', 'expired'] as const)('passes through %s', async (status) => {
    mockValidate.mockResolvedValue({ status })

    await expect(validateShareToken('raw-token', '1.2.3.4')).resolves.toEqual({ status })
  })

  // The guard chain (hash lookup, revocation, expiry) and the LINK_VIEWED audit
  // write all live in the backend now, so nothing reaching this page can bypass
  // them (Rules 3 + 4). This module must contain no such logic of its own.
  it('performs no local access control — it only adapts the wire shape', async () => {
    mockValidate.mockResolvedValue({ status: 'revoked' })

    const result = await validateShareToken('raw-token', '1.2.3.4')

    // one call out, verdict taken from the backend verbatim
    expect(mockValidate).toHaveBeenCalledTimes(1)
    expect(result).toEqual({ status: 'revoked' })
  })
})
