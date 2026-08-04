/**
 * @jest-environment node
 */
/**
 * signInAction/signUpAction talk to the backend with a raw fetch() (not
 * lib/api.ts's typed client) because they need the raw Response to relay
 * the backend's Set-Cookie header onto the browser — see the comment above
 * relayTokenCookie in ../auth.ts and the identical pattern already tested
 * implicitly via lib/actions/selectRole.ts. This file forces the node jest
 * environment (matching lib/__tests__/api.server.test.ts) since next/headers
 * is a server-only module.
 */
import { cookies } from 'next/headers'

jest.mock('next/headers', () => ({ cookies: jest.fn() }))
jest.mock('next/navigation', () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))

import { signInAction, signUpAction } from '../auth'

const mockCookies = jest.mocked(cookies)

const mockCookieSet = jest.fn()

const fetchMock = (): jest.Mock => global.fetch as jest.Mock

type MockResponseInit = {
  readonly ok: boolean
  readonly status: number
  readonly body?: unknown
  readonly setCookie?: string
}

const mockFetchOnce = (init: MockResponseInit): void => {
  fetchMock().mockResolvedValueOnce({
    ok: init.ok,
    status: init.status,
    json: () => Promise.resolve(init.body),
    headers: { getSetCookie: () => (init.setCookie ? [init.setCookie] : []) },
  })
}

const expectRedirectTo = async (promise: Promise<unknown>, url: string): Promise<void> => {
  await expect(promise).rejects.toThrow(`REDIRECT:${url}`)
}

const formData = (fields: Record<string, string>): FormData => {
  const fd = new FormData()
  Object.entries(fields).forEach(([key, value]) => fd.set(key, value))
  return fd
}

describe('signInAction', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Reflect.set(process.env, 'API_URL', 'http://backend.internal:3001')
    Reflect.set(global, 'fetch', jest.fn())
    mockCookies.mockReturnValue({ set: mockCookieSet } as unknown as ReturnType<typeof cookies>)
  })

  afterEach(() => {
    Reflect.deleteProperty(process.env, 'API_URL')
  })

  it('redirects with InvalidInput without calling the backend when the email is missing', async () => {
    await expectRedirectTo(
      signInAction(formData({ email: '', password: 'hunter22' })),
      '/auth/signin?mode=signin&error=InvalidInput',
    )
    expect(fetchMock()).not.toHaveBeenCalled()
  })

  it('redirects with InvalidCredentials on a 401', async () => {
    mockFetchOnce({ ok: false, status: 401 })
    await expectRedirectTo(
      signInAction(formData({ email: 'a@b.com', password: 'wrong' })),
      '/auth/signin?mode=signin&error=InvalidCredentials',
    )
  })

  it('redirects with SetupFailed on an unexpected backend failure', async () => {
    mockFetchOnce({ ok: false, status: 500 })
    await expectRedirectTo(
      signInAction(formData({ email: 'a@b.com', password: 'hunter22' })),
      '/auth/signin?mode=signin&error=SetupFailed',
    )
  })

  it('redirects with SetupFailed when fetch itself throws (offline/DNS)', async () => {
    fetchMock().mockRejectedValueOnce(new Error('network down'))
    await expectRedirectTo(
      signInAction(formData({ email: 'a@b.com', password: 'hunter22' })),
      '/auth/signin?mode=signin&error=SetupFailed',
    )
  })

  it('relays the token cookie and redirects a tenant to /profile on success', async () => {
    mockFetchOnce({ ok: true, status: 200, body: { role: 'TENANT' }, setCookie: 'token=abc123; Path=/; HttpOnly' })
    await expectRedirectTo(signInAction(formData({ email: 'a@b.com', password: 'hunter22' })), '/profile')
    expect(mockCookieSet).toHaveBeenCalledWith('token', 'abc123', expect.objectContaining({ httpOnly: true }))
  })

  it('redirects a landlord to /dashboard on success', async () => {
    mockFetchOnce({ ok: true, status: 200, body: { role: 'LANDLORD' }, setCookie: 'token=abc123; Path=/' })
    await expectRedirectTo(signInAction(formData({ email: 'a@b.com', password: 'hunter22' })), '/dashboard')
  })

  it('sends the login request to /api/v1/auth/login with the submitted credentials', async () => {
    mockFetchOnce({ ok: true, status: 200, body: { role: 'TENANT' }, setCookie: 'token=abc123' })
    await signInAction(formData({ email: 'a@b.com', password: 'hunter22' })).catch(() => undefined)
    expect(fetchMock()).toHaveBeenCalledWith(
      'http://backend.internal:3001/api/v1/auth/login',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'a@b.com', password: 'hunter22' }) }),
    )
  })
})

describe('signUpAction', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Reflect.set(process.env, 'API_URL', 'http://backend.internal:3001')
    Reflect.set(global, 'fetch', jest.fn())
    mockCookies.mockReturnValue({ set: mockCookieSet } as unknown as ReturnType<typeof cookies>)
  })

  afterEach(() => {
    Reflect.deleteProperty(process.env, 'API_URL')
  })

  it('redirects with InvalidInput without calling the backend when the password is too short', async () => {
    await expectRedirectTo(
      signUpAction(formData({ name: 'Alex', email: 'a@b.com', password: 'short', role: 'TENANT' })),
      '/auth/signin?mode=signup&error=InvalidInput',
    )
    expect(fetchMock()).not.toHaveBeenCalled()
  })

  it('redirects with EmailTaken on a 400', async () => {
    mockFetchOnce({ ok: false, status: 400 })
    await expectRedirectTo(
      signUpAction(formData({ name: 'Alex', email: 'a@b.com', password: 'hunter22', role: 'TENANT' })),
      '/auth/signin?mode=signup&error=EmailTaken',
    )
  })

  it('redirects a brand-new tenant to /onboarding on success (nothing in their vault yet)', async () => {
    mockFetchOnce({ ok: true, status: 201, body: { role: 'TENANT' }, setCookie: 'token=abc123' })
    await expectRedirectTo(
      signUpAction(formData({ name: 'Alex', email: 'a@b.com', password: 'hunter22', role: 'TENANT' })),
      '/onboarding',
    )
  })

  it('redirects a brand-new landlord to /dashboard on success', async () => {
    mockFetchOnce({ ok: true, status: 201, body: { role: 'LANDLORD' }, setCookie: 'token=abc123' })
    await expectRedirectTo(
      signUpAction(formData({ name: 'Alex', email: 'a@b.com', password: 'hunter22', role: 'LANDLORD' })),
      '/dashboard',
    )
  })

  it('sends the register request to /api/v1/auth/register with name, email, password and role', async () => {
    mockFetchOnce({ ok: true, status: 201, body: { role: 'TENANT' }, setCookie: 'token=abc123' })
    await signUpAction(formData({ name: 'Alex', email: 'a@b.com', password: 'hunter22', role: 'TENANT' })).catch(
      () => undefined,
    )
    expect(fetchMock()).toHaveBeenCalledWith(
      'http://backend.internal:3001/api/v1/auth/register',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Alex', email: 'a@b.com', password: 'hunter22', role: 'TENANT' }),
      }),
    )
  })

  it('rejects an invalid role without calling the backend', async () => {
    await expectRedirectTo(
      signUpAction(formData({ name: 'Alex', email: 'a@b.com', password: 'hunter22', role: 'ADMIN' })),
      '/auth/signin?mode=signup&error=InvalidInput',
    )
    expect(fetchMock()).not.toHaveBeenCalled()
  })
})
