/**
 * Browser-path tests for the typed API client. This file runs under jest's
 * default jsdom environment, where `window` is defined, so api.ts takes the
 * `credentials: 'include'` branch — see api.server.test.ts for the
 * server-side (Server Component/Action, `cookies()`-forwarding) branch.
 */
import * as api from '../api'

type MockResponseInit = {
  readonly status: number
  readonly body?: unknown
  readonly ok?: boolean
}

type FetchCall = readonly [string, RequestInit & { readonly headers?: Record<string, string> }]

const fetchMock = (): jest.Mock => global.fetch as jest.Mock

const lastFetchCall = (): FetchCall => fetchMock().mock.calls[0] as FetchCall

const mockFetchOnce = (init: MockResponseInit): void => {
  fetchMock().mockResolvedValueOnce({
    ok: init.ok ?? (init.status >= 200 && init.status < 300),
    status: init.status,
    url: 'https://api.example.com/api/v1/auth/me',
    json: () => Promise.resolve(init.body),
  })
}

const validUser = { id: 'u-1', email: 'a@b.com', name: 'Ada', role: 'TENANT' as const }

describe('api client — browser path', () => {
  beforeEach(() => {
    Reflect.set(process.env, 'NEXT_PUBLIC_API_URL', 'https://api.example.com')
    Reflect.set(global, 'fetch', jest.fn())
  })

  afterEach(() => {
    Reflect.deleteProperty(process.env, 'NEXT_PUBLIC_API_URL')
    jest.resetAllMocks()
  })

  it('decodes a successful response against the expected codec', async () => {
    mockFetchOnce({ status: 200, body: validUser })
    const user = await api.fetchCurrentUser()
    expect(user).toEqual(validUser)
  })

  it('sends credentials: "include" so the browser attaches the httpOnly cookie cross-origin', async () => {
    mockFetchOnce({ status: 200, body: validUser })
    await api.fetchCurrentUser()
    const [, init] = lastFetchCall()
    expect(init.credentials).toBe('include')
  })

  it('does not attach a manual Cookie header in the browser (the browser owns cookies there)', async () => {
    mockFetchOnce({ status: 200, body: validUser })
    await api.fetchCurrentUser()
    const [, init] = lastFetchCall()
    expect(init.headers?.Cookie).toBeUndefined()
  })

  it('throws immediately if NEXT_PUBLIC_API_URL is missing, instead of calling a relative path', async () => {
    Reflect.deleteProperty(process.env, 'NEXT_PUBLIC_API_URL')
    await expect(api.fetchCurrentUser()).rejects.toThrow(/Missing API base URL/)
    expect(fetchMock()).not.toHaveBeenCalled()
  })

  it('wraps a decode failure in ApiDecodeError without leaking the io-ts report as the message', async () => {
    mockFetchOnce({ status: 200, body: { id: 'u-1' } }) // missing email/name/role
    const caught: unknown = await api.fetchCurrentUser().catch((err: unknown) => err)
    expect(caught).toBeInstanceOf(api.ApiDecodeError)
    expect((caught as Error).message).toBe('Received an unexpected response from the server.')
    expect((caught as Error).message).not.toMatch(/role|email|Invalid value/)
  })

  it.each([
    [401, api.ApiUnauthorizedError],
    [403, api.ApiForbiddenError],
    [404, api.ApiNotFoundError],
    [409, api.ApiConflictError],
    [400, api.ApiValidationError],
    [422, api.ApiValidationError],
    [500, api.ApiServerError],
    [502, api.ApiServerError],
  ])('maps HTTP %d onto %p', async (status, ErrorClass) => {
    mockFetchOnce({ status, body: { error: 'boom' } })
    await expect(api.fetchCurrentUser()).rejects.toBeInstanceOf(ErrorClass)
  })

  it("surfaces the backend's sanitized error message for 4xx responses", async () => {
    mockFetchOnce({ status: 409, body: { error: 'Grant already revoked' } })
    await expect(api.fetchCurrentUser()).rejects.toThrow('Grant already revoked')
  })

  it('never exposes raw 5xx body text — always a fixed generic message', async () => {
    mockFetchOnce({
      status: 500,
      body: { error: 'duplicate key value violates unique constraint "tenant_email_key"' },
    })
    const caught: unknown = await api.fetchCurrentUser().catch((err: unknown) => err)
    expect(caught).toBeInstanceOf(api.ApiServerError)
    expect((caught as Error).message).toBe('Something went wrong on our end. Please try again.')
    expect((caught as Error).message).not.toMatch(/constraint|tenant_email_key/)
  })

  it('wraps a network failure (fetch throws) in ApiNetworkError', async () => {
    fetchMock().mockRejectedValueOnce(new Error('ECONNREFUSED'))
    await expect(api.fetchCurrentUser()).rejects.toBeInstanceOf(api.ApiNetworkError)
  })

  it('strips storageKey from the document upload-url response even if the backend sends it', async () => {
    mockFetchOnce({
      status: 200,
      body: {
        uploadUrl: 'https://s3.example.com/put',
        documentId: 'doc-1',
        storageKey: 'tenants/t-1/abc/id.pdf',
      },
    })
    const result = await api.requestDocumentUploadUrl({
      type: 'GOVERNMENT_ID',
      fileName: 'id.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
    })
    expect(result).toEqual({ uploadUrl: 'https://s3.example.com/put', documentId: 'doc-1' })
    expect(result).not.toHaveProperty('storageKey')
  })

  it('decodes Property.rent whether the backend sends it as a Decimal-string or a number', async () => {
    mockFetchOnce({
      status: 200,
      body: [
        {
          id: 'p-1',
          landlordId: 'l-1',
          address: '123 Main St',
          unitNumber: null,
          city: 'Toronto',
          rent: '1500.00',
          bedrooms: 2,
          applySlug: 'abc',
          status: 'ACTIVE',
          requiredDocs: [],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          applicationCount: 3,
        },
      ],
    })
    const [property] = await api.fetchProperties()
    expect(property.rent).toBe(1500)
    expect(typeof property.rent).toBe('number')
  })

  it('resolves a void request (204) without attempting to decode a body', async () => {
    fetchMock().mockResolvedValueOnce({
      ok: true,
      status: 204,
      url: 'https://api.example.com/api/v1/auth/logout',
      json: () => Promise.reject(new Error('should never be called for a 204')),
    })
    await expect(api.logoutAccount()).resolves.toBeUndefined()
  })
})
