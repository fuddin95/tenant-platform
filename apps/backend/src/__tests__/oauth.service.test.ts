import { UnauthorizedError } from '../types/errors';

const mockGenerateAuthUrl = jest.fn();
const mockGetToken = jest.fn();
const mockVerifyIdToken = jest.fn();

jest.mock('google-auth-library', () => ({
  OAuth2Client: jest.fn().mockImplementation(() => ({
    generateAuthUrl: mockGenerateAuthUrl,
    getToken: mockGetToken,
    verifyIdToken: mockVerifyIdToken,
  })),
}));

// Imported after the mock so the mocked constructor is in place.
import { makeOAuthService, makePendingRegistrationService } from '../services/oauth.service';

describe('makeOAuthService', () => {
  const config = {
    clientId: 'client-id',
    clientSecret: 'client-secret',
    redirectUri: 'http://localhost:3001/api/auth/google/callback',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('generates a random, non-empty state on each call', () => {
    const oauth = makeOAuthService(config);
    const a = oauth.generateState();
    const b = oauth.generateState();

    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a).not.toBe(b);
  });

  it('builds a consent URL requesting openid, email, and profile scopes with the given state', () => {
    mockGenerateAuthUrl.mockReturnValue('https://accounts.google.com/o/oauth2/v2/auth?mock=1');
    const oauth = makeOAuthService(config);

    const url = oauth.getConsentUrl('the-state');

    expect(url).toBe('https://accounts.google.com/o/oauth2/v2/auth?mock=1');
    expect(mockGenerateAuthUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: ['openid', 'email', 'profile'],
        state: 'the-state',
      }),
    );
  });

  it('exchanges a code for a verified profile', async () => {
    mockGetToken.mockResolvedValue({ tokens: { id_token: 'the-id-token' } });
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        email: 'user@example.com',
        name: 'A User',
        sub: 'google-sub-1',
        email_verified: true,
      }),
    });
    const oauth = makeOAuthService(config);

    const profile = await oauth.exchangeCodeForProfile('auth-code');

    expect(profile).toEqual({ email: 'user@example.com', name: 'A User', googleId: 'google-sub-1' });
    expect(mockGetToken).toHaveBeenCalledWith('auth-code');
    expect(mockVerifyIdToken).toHaveBeenCalledWith(
      expect.objectContaining({ idToken: 'the-id-token', audience: config.clientId }),
    );
  });

  it('rejects an unverified email', async () => {
    mockGetToken.mockResolvedValue({ tokens: { id_token: 'the-id-token' } });
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        email: 'user@example.com',
        name: 'A User',
        sub: 'google-sub-1',
        email_verified: false,
      }),
    });
    const oauth = makeOAuthService(config);

    await expect(oauth.exchangeCodeForProfile('auth-code')).rejects.toThrow(UnauthorizedError);
  });

  it('rejects when Google returns no ID token', async () => {
    mockGetToken.mockResolvedValue({ tokens: {} });
    const oauth = makeOAuthService(config);

    await expect(oauth.exchangeCodeForProfile('auth-code')).rejects.toThrow(UnauthorizedError);
  });

  it('wraps a token-exchange failure without leaking the underlying error', async () => {
    mockGetToken.mockRejectedValue(new Error('network exploded with secret client_secret=abc'));
    const oauth = makeOAuthService(config);

    await expect(oauth.exchangeCodeForProfile('auth-code')).rejects.toThrow(UnauthorizedError);
  });

  it('rejects a profile missing required fields', async () => {
    mockGetToken.mockResolvedValue({ tokens: { id_token: 'the-id-token' } });
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email_verified: true }),
    });
    const oauth = makeOAuthService(config);

    await expect(oauth.exchangeCodeForProfile('auth-code')).rejects.toThrow(UnauthorizedError);
  });
});

describe('makePendingRegistrationService', () => {
  it('signs and verifies a round trip', () => {
    const service = makePendingRegistrationService('a-base-secret-that-is-long-enough');

    const token = service.sign({ email: 'user@example.com', name: 'A User', googleId: 'google-sub-1' });
    const payload = service.verify(token);

    expect(payload).toMatchObject({ email: 'user@example.com', name: 'A User', googleId: 'google-sub-1' });
  });

  it('rejects a tampered token', () => {
    const service = makePendingRegistrationService('a-base-secret-that-is-long-enough');

    expect(() => service.verify('not-a-real-token')).toThrow(UnauthorizedError);
  });

  it('is cryptographically isolated from a different base secret', () => {
    const serviceA = makePendingRegistrationService('secret-a-that-is-long-enough-too');
    const serviceB = makePendingRegistrationService('secret-b-that-is-long-enough-too');

    const token = serviceA.sign({ email: 'user@example.com', name: 'A User', googleId: 'google-sub-1' });

    expect(() => serviceB.verify(token)).toThrow(UnauthorizedError);
  });
});
