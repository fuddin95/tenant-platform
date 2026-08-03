/**
 * @jest-environment node
 */
/**
 * Server-path tests for the typed API client. Forcing the `node` jest
 * environment (instead of the project default, jsdom) means `window` is
 * undefined here, so api.ts takes the cookies()-forwarding branch — a
 * plain fetch from a Server Component/Action does NOT automatically
 * forward the incoming request's cookies to a different origin, which is
 * exactly what this branch works around. See api.browser.test.ts for the
 * browser (`credentials: 'include'`) branch.
 */
import { cookies } from 'next/headers'

jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}))

import * as api from '../api'

const mockCookies = jest.mocked(cookies)

type FetchCall = readonly [string, RequestInit & { readonly headers?: Record<string, string> }]

const fetchMock = (): jest.Mock => global.fetch as jest.Mock

const lastFetchCall = (): FetchCall => fetchMock().mock.calls[0] as FetchCall

const validUser = { id: 'u-1', email: 'a@b.com', name: 'Ada', role: 'TENANT' as const }

/** Minimal stand-in for Next's ReadonlyRequestCookies — only `getAll` is used by api.ts. */
const cookieJar = (entries: ReadonlyArray<{ readonly name: string; readonly value: string }>) =>
  ({ getAll: () => entries }) as unknown as ReturnType<typeof cookies>

describe('api client — server path', () => {
  beforeEach(() => {
    Reflect.set(process.env, 'API_URL', 'http://backend.internal:3001')
    Reflect.set(process.env, 'NEXT_PUBLIC_API_URL', 'https://public.example.com')
    Reflect.set(
      global,
      'fetch',
      jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        url: 'http://backend.internal:3001/api/v1/auth/me',
        json: () => Promise.resolve(validUser),
      }),
    )
    mockCookies.mockReturnValue(
      cookieJar([
        { name: 'token', value: 'jwt-abc' },
        { name: 'other-cookie', value: 'x' },
      ]),
    )
  })

  afterEach(() => {
    Reflect.deleteProperty(process.env, 'API_URL')
    Reflect.deleteProperty(process.env, 'NEXT_PUBLIC_API_URL')
    jest.resetAllMocks()
  })

  it('reads the incoming request cookies via next/headers and forwards them as a Cookie header', async () => {
    await api.fetchCurrentUser()
    const [, init] = lastFetchCall()
    expect(init.headers?.Cookie).toBe('token=jwt-abc; other-cookie=x')
  })

  it('does not set credentials: "include" on the server (there is no browser cookie jar there)', async () => {
    await api.fetchCurrentUser()
    const [, init] = lastFetchCall()
    expect(init.credentials).toBeUndefined()
  })

  it('omits the Cookie header entirely when there is nothing to forward', async () => {
    mockCookies.mockReturnValue(cookieJar([]))
    await api.fetchCurrentUser()
    const [, init] = lastFetchCall()
    expect(init.headers?.Cookie).toBeUndefined()
  })

  it('prefers the internal API_URL over NEXT_PUBLIC_API_URL when both are set', async () => {
    await api.fetchCurrentUser()
    const [url] = lastFetchCall()
    expect(url).toBe('http://backend.internal:3001/api/v1/auth/me')
  })

  it('falls back to NEXT_PUBLIC_API_URL when API_URL is not set', async () => {
    Reflect.deleteProperty(process.env, 'API_URL')
    await api.fetchCurrentUser()
    const [url] = lastFetchCall()
    expect(url).toBe('https://public.example.com/api/v1/auth/me')
  })

  it('throws immediately if neither API_URL nor NEXT_PUBLIC_API_URL is set', async () => {
    Reflect.deleteProperty(process.env, 'API_URL')
    Reflect.deleteProperty(process.env, 'NEXT_PUBLIC_API_URL')
    await expect(api.fetchCurrentUser()).rejects.toThrow(/Missing API base URL/)
    expect(fetchMock()).not.toHaveBeenCalled()
  })
})
