import request from 'supertest';
import { makeAuthHandlers } from '../handlers/auth.handlers';
import { makeAuthRouter } from '../routes/auth';
import { createApp } from '../server';
import type { AuthService, SafeUser } from '../services/auth.service';
import type { OAuthService, PendingRegistrationService } from '../services/oauth.service';
import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../types/errors';

const LANDLORD_USER: SafeUser = { id: 'landlord-1', email: 'l@test.com', name: 'Landlord', role: 'LANDLORD' };
const TENANT_USER: SafeUser = { id: 'tenant-1', email: 't@test.com', name: 'Tenant', role: 'TENANT' };
const FRONTEND_URL = 'http://localhost:3000';

// @types/superagent types Response.headers as { [index: string]: string }, but
// Node always sends multiple Set-Cookie headers back as a real string array —
// this test-only helper recovers that array so we can assert on a specific
// cookie regardless of how many the response set.
const setCookies = (res: request.Response): string[] => res.headers['set-cookie'] as unknown as string[];

const makeApp = (
  service: jest.Mocked<AuthService>,
  requireAuth: RequestHandler,
  oauthService: jest.Mocked<OAuthService>,
  pendingRegistration: jest.Mocked<PendingRegistrationService>,
) => {
  const handlers = makeAuthHandlers(
    service as unknown as AuthService,
    oauthService as unknown as OAuthService,
    pendingRegistration as unknown as PendingRegistrationService,
    FRONTEND_URL,
  );
  const authRouter = makeAuthRouter(handlers, requireAuth);
  return createApp([{ path: '/api/auth', router: authRouter }]);
};

describe('auth handlers', () => {
  let mockService: jest.Mocked<AuthService>;
  let mockRequireAuth: jest.MockedFunction<RequestHandler>;
  let mockOAuthService: jest.Mocked<OAuthService>;
  let mockPendingRegistration: jest.Mocked<PendingRegistrationService>;

  beforeEach(() => {
    mockService = {
      register: jest.fn(),
      login: jest.fn(),
      getMe: jest.fn(),
      resolveGoogleUser: jest.fn(),
      completeRegistration: jest.fn(),
    };
    mockRequireAuth = jest.fn((_req, _res, next) => next()) as jest.MockedFunction<RequestHandler>;
    mockOAuthService = {
      generateState: jest.fn().mockReturnValue('random-state'),
      getConsentUrl: jest.fn().mockReturnValue('https://accounts.google.com/o/oauth2/v2/auth?mock=1'),
      exchangeCodeForProfile: jest.fn(),
    };
    mockPendingRegistration = {
      sign: jest.fn().mockReturnValue('pending-token'),
      verify: jest.fn(),
    };
  });

  describe('POST /api/auth/register', () => {
    it('returns 201 with user object and sets httpOnly cookie', async () => {
      mockService.register.mockResolvedValue({ token: 'jwt-token', user: LANDLORD_USER });

      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .post('/api/auth/register')
        .send({ email: 'l@test.com', name: 'Landlord', password: 'password123', role: 'LANDLORD' });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 'landlord-1', email: 'l@test.com', role: 'LANDLORD' });
      expect(res.body).not.toHaveProperty('passwordHash');
      expect(res.headers['set-cookie']).toBeDefined();
      expect(res.headers['set-cookie'][0]).toContain('token=jwt-token');
      expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
    });

    it('creates profile shell when registering as TENANT', async () => {
      mockService.register.mockResolvedValue({ token: 'jwt-token', user: TENANT_USER });

      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .post('/api/auth/register')
        .send({ email: 't@test.com', name: 'Tenant', password: 'password123', role: 'TENANT' });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ role: 'TENANT' });
      expect(mockService.register).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'TENANT' }),
      );
    });

    it('returns 400 for invalid body', async () => {
      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .post('/api/auth/register')
        .send({ email: 'not-an-email', password: '123' });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 with user object and sets httpOnly cookie', async () => {
      mockService.login.mockResolvedValue({ token: 'jwt-token', user: LANDLORD_USER });

      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .post('/api/auth/login')
        .send({ email: 'l@test.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: 'landlord-1', email: 'l@test.com', role: 'LANDLORD' });
      expect(res.headers['set-cookie'][0]).toContain('token=jwt-token');
    });

    it('returns 401 for wrong credentials', async () => {
      mockService.login.mockRejectedValue(new UnauthorizedError('Invalid credentials'));

      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .post('/api/auth/login')
        .send({ email: 'l@test.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ error: 'Invalid credentials' });
    });
  });

  describe('POST /api/auth/logout', () => {
    it('returns 204 and clears the token cookie', async () => {
      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .post('/api/auth/logout')
        .set('Cookie', 'token=old-token');

      expect(res.status).toBe(204);
      expect(res.headers['set-cookie'][0]).toContain('token=;');
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns current user when authenticated', async () => {
      mockRequireAuth.mockImplementation((req, _res, next) => {
        req.user = { sub: 'landlord-1', role: 'LANDLORD', email: 'l@test.com' };
        next();
      });
      mockService.getMe.mockResolvedValue(LANDLORD_USER);

      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .get('/api/auth/me')
        .set('Cookie', 'token=valid-token');

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: 'landlord-1', role: 'LANDLORD' });
    });

    it('returns 401 when not authenticated', async () => {
      mockRequireAuth.mockImplementation((_req, _res, next) => {
        next(new UnauthorizedError('Authentication required'));
      });

      const res = await request(makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration))
        .get('/api/auth/me');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/google', () => {
    it('redirects to the Google consent URL with a state cookie', async () => {
      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      ).get('/api/auth/google');

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('https://accounts.google.com/o/oauth2/v2/auth?mock=1');
      expect(mockOAuthService.getConsentUrl).toHaveBeenCalledWith('random-state');
      expect(res.headers['set-cookie'][0]).toContain('oauth_state=random-state');
      expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
    });
  });

  describe('GET /api/auth/google/callback', () => {
    it('rejects a state that does not match the saved cookie', async () => {
      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      )
        .get('/api/auth/google/callback?code=abc&state=attacker-state')
        .set('Cookie', 'oauth_state=real-state');

      expect(res.status).toBe(401);
      expect(mockOAuthService.exchangeCodeForProfile).not.toHaveBeenCalled();
    });

    it('rejects when there is no saved state cookie at all', async () => {
      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      ).get('/api/auth/google/callback?code=abc&state=some-state');

      expect(res.status).toBe(401);
    });

    it('sets the JWT cookie and redirects to the frontend for a known user', async () => {
      mockOAuthService.exchangeCodeForProfile.mockResolvedValue({
        email: 'l@test.com',
        name: 'Landlord',
        googleId: 'google-sub-1',
      });
      mockService.resolveGoogleUser.mockResolvedValue({ token: 'jwt-token', user: LANDLORD_USER });

      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      )
        .get('/api/auth/google/callback?code=abc&state=real-state')
        .set('Cookie', 'oauth_state=real-state');

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(FRONTEND_URL);
      expect(setCookies(res).some((c) => c.includes('token=jwt-token'))).toBe(true);
    });

    it('signs a pending token and redirects to role selection for an unknown user', async () => {
      mockOAuthService.exchangeCodeForProfile.mockResolvedValue({
        email: 'new@test.com',
        name: 'New Person',
        googleId: 'google-sub-2',
      });
      mockService.resolveGoogleUser.mockResolvedValue({
        requiresRoleSelection: true,
        email: 'new@test.com',
        name: 'New Person',
        googleId: 'google-sub-2',
      });

      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      )
        .get('/api/auth/google/callback?code=abc&state=real-state')
        .set('Cookie', 'oauth_state=real-state');

      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(`${FRONTEND_URL}/auth/select-role`);
      expect(mockPendingRegistration.sign).toHaveBeenCalledWith({
        email: 'new@test.com',
        name: 'New Person',
        googleId: 'google-sub-2',
      });
      expect(
        setCookies(res).some((c) => c.includes('pending_registration=pending-token')),
      ).toBe(true);
    });
  });

  describe('POST /api/auth/complete-registration', () => {
    it('creates the account from the verified pending token and ignores client-asserted identity', async () => {
      mockPendingRegistration.verify.mockReturnValue({
        email: 'verified@test.com',
        name: 'Verified Person',
        googleId: 'google-sub-3',
      });
      mockService.completeRegistration.mockResolvedValue({ token: 'jwt-token', user: TENANT_USER });

      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      )
        .post('/api/auth/complete-registration')
        // Client tries to assert a different email/role directly — must be ignored.
        .send({ role: 'TENANT', email: 'attacker@evil.com' })
        .set('Cookie', 'pending_registration=some-pending-token');

      expect(res.status).toBe(201);
      expect(mockService.completeRegistration).toHaveBeenCalledWith({
        email: 'verified@test.com',
        name: 'Verified Person',
        role: 'TENANT',
      });
      expect(setCookies(res).some((c) => c.includes('token=jwt-token'))).toBe(true);
    });

    it('returns 401 when there is no pending registration cookie', async () => {
      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      )
        .post('/api/auth/complete-registration')
        .send({ role: 'TENANT' });

      expect(res.status).toBe(401);
      expect(mockService.completeRegistration).not.toHaveBeenCalled();
    });

    it('returns 400 for an invalid role', async () => {
      const res = await request(
        makeApp(mockService, mockRequireAuth, mockOAuthService, mockPendingRegistration),
      )
        .post('/api/auth/complete-registration')
        .send({ role: 'ADMIN' })
        .set('Cookie', 'pending_registration=some-pending-token');

      expect(res.status).toBe(400);
    });
  });
});
