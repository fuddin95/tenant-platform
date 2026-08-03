import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { UnauthorizedError } from '../types/errors';

const GOOGLE_SCOPES = ['openid', 'email', 'profile'];
const PENDING_TOKEN_TTL = '15m';
// Derived from JWT_SECRET but with a distinct HMAC key so a pending-registration
// token can NEVER be verified as (or confused with) a real auth-cookie JWT, and
// vice versa — the two token families are cryptographically unrelated even
// though they both start from the same base secret.
const derivePendingSecret = (baseSecret: string): string =>
  crypto.createHash('sha256').update(`${baseSecret}:pending-registration`).digest('hex');

export type GoogleProfile = {
  email: string;
  name: string;
  googleId: string;
};

export type OAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

export type OAuthService = {
  generateState: () => string;
  getConsentUrl: (state: string) => string;
  exchangeCodeForProfile: (code: string) => Promise<GoogleProfile>;
};

export const makeOAuthService = (config: OAuthConfig): OAuthService => {
  const client = new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri);

  return {
    generateState: () => crypto.randomBytes(32).toString('hex'),

    getConsentUrl: (state) =>
      client.generateAuthUrl({
        access_type: 'online',
        scope: GOOGLE_SCOPES,
        state,
        prompt: 'consent',
      }),

    exchangeCodeForProfile: async (code) => {
      let idToken: string | null | undefined;
      try {
        const { tokens } = await client.getToken(code);
        idToken = tokens.id_token;
      } catch {
        throw new UnauthorizedError('Failed to exchange authorization code with Google');
      }

      if (!idToken) {
        throw new UnauthorizedError('Google did not return an ID token');
      }

      let payload;
      try {
        const ticket = await client.verifyIdToken({ idToken, audience: config.clientId });
        payload = ticket.getPayload();
      } catch {
        throw new UnauthorizedError('Invalid Google ID token');
      }

      if (!payload?.email || !payload.sub) {
        throw new UnauthorizedError('Incomplete Google profile');
      }
      if (!payload.email_verified) {
        throw new UnauthorizedError('Google email is not verified');
      }

      return {
        email: payload.email,
        name: payload.name ?? payload.email,
        googleId: payload.sub,
      };
    },
  };
};

export type PendingRegistrationPayload = {
  email: string;
  name: string;
  googleId: string;
};

export type PendingRegistrationService = {
  sign: (payload: PendingRegistrationPayload) => string;
  verify: (token: string) => PendingRegistrationPayload;
};

export const makePendingRegistrationService = (baseSecret: string): PendingRegistrationService => {
  const secret = derivePendingSecret(baseSecret);

  return {
    sign: (payload) => jwt.sign(payload, secret, { expiresIn: PENDING_TOKEN_TTL }),
    verify: (token) => {
      try {
        // Cast is safe: we control every call site that signs this token above,
        // and the payload shape is validated by TS at the sign() call site.
        return jwt.verify(token, secret) as PendingRegistrationPayload;
      } catch {
        throw new UnauthorizedError('Pending registration has expired or is invalid');
      }
    },
  };
};
