import { z } from 'zod';
import type { RequestHandler } from 'express';
import type { AuthService } from '../services/auth.service';
import type { OAuthService, PendingRegistrationService } from '../services/oauth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { UnauthorizedError } from '../types/errors';

const RegisterSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(8),
  role: z.enum(['LANDLORD', 'TENANT']),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const GoogleCallbackQuerySchema = z.object({
  code: z.string().min(1).optional(),
  state: z.string().min(1).optional(),
  error: z.string().optional(),
});

const CompleteRegistrationSchema = z.object({
  role: z.enum(['LANDLORD', 'TENANT']),
});

const COOKIE_NAME = 'token';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const STATE_COOKIE_NAME = 'oauth_state';
const STATE_COOKIE_MAX_AGE = 10 * 60 * 1000;
const PENDING_COOKIE_NAME = 'pending_registration';
const PENDING_COOKIE_MAX_AGE = 15 * 60 * 1000;

const isProd = process.env.NODE_ENV === 'production';

const cookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'strict' as const,
  maxAge: COOKIE_MAX_AGE,
};

// SameSite=Lax (not Strict): the browser must send this cookie back on the
// top-level GET redirect Google issues from accounts.google.com to our own
// callback URL. That hop is a genuine cross-site navigation, and Strict
// cookies are withheld on cross-site requests entirely — only Lax allows
// them through for top-level GET navigation. This is the standard pattern
// for OAuth state/CSRF cookies.
const stateCookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  maxAge: STATE_COOKIE_MAX_AGE,
};

// Set by our own callback handler and only ever read back by a same-site
// fetch() from the frontend, so Strict is safe (and preferred) here.
const pendingCookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'strict' as const,
  maxAge: PENDING_COOKIE_MAX_AGE,
};

export type AuthHandlers = {
  register: RequestHandler;
  login: RequestHandler;
  logout: RequestHandler;
  me: RequestHandler;
  googleRedirect: RequestHandler;
  googleCallback: RequestHandler;
  completeRegistration: RequestHandler;
};

// Answered by both Google routes when the provider is switched off, so a
// disabled deployment gives a truthful "not available here" rather than a 500
// from a service that was never constructed.
const OAUTH_DISABLED_BODY = { error: 'Google sign-in is disabled on this deployment' };

export const makeAuthHandlers = (
  service: AuthService,
  // null when OAUTH_ENABLED=false — see readOAuthConfig in container.ts.
  oauthService: OAuthService | null,
  pendingRegistration: PendingRegistrationService,
  frontendUrl: string,
): AuthHandlers => ({
  register: asyncHandler(async (req, res) => {
    const input = RegisterSchema.parse(req.body);
    const { token, user } = await service.register(input);
    res.cookie(COOKIE_NAME, token, cookieOpts).status(201).json(user);
  }),

  login: asyncHandler(async (req, res) => {
    const input = LoginSchema.parse(req.body);
    const { token, user } = await service.login(input);
    res.cookie(COOKIE_NAME, token, cookieOpts).json(user);
  }),

  logout: (_req, res) => {
    res.clearCookie(COOKIE_NAME).status(204).end();
  },

  me: asyncHandler(async (req, res) => {
    const user = await service.getMe(req.user.sub, req.user.role);
    res.json(user);
  }),

  googleRedirect: (_req, res) => {
    if (!oauthService) {
      res.status(503).json(OAUTH_DISABLED_BODY);
      return;
    }
    const state = oauthService.generateState();
    res.cookie(STATE_COOKIE_NAME, state, stateCookieOpts);
    res.redirect(oauthService.getConsentUrl(state));
  },

  googleCallback: asyncHandler(async (req, res) => {
    if (!oauthService) {
      res.status(503).json(OAUTH_DISABLED_BODY);
      return;
    }
    const { code, state, error } = GoogleCallbackQuerySchema.parse(req.query);
    const cookies = req.cookies as Record<string, string | undefined>;
    const savedState = cookies[STATE_COOKIE_NAME];
    res.clearCookie(STATE_COOKIE_NAME);

    if (error) {
      res.redirect(`${frontendUrl}/auth/signin?error=google_denied`);
      return;
    }
    // Anti-CSRF: the state we get back must match the one we minted and
    // stored server-side (via cookie) before redirecting to Google. Never
    // trust a state value the client could have supplied on its own.
    if (!code || !state || !savedState || savedState !== state) {
      throw new UnauthorizedError('Invalid or missing OAuth state');
    }

    const profile = await oauthService.exchangeCodeForProfile(code);
    const result = await service.resolveGoogleUser(profile);

    if ('requiresRoleSelection' in result) {
      const pendingToken = pendingRegistration.sign({
        email: result.email,
        name: result.name,
        googleId: result.googleId,
      });
      res.cookie(PENDING_COOKIE_NAME, pendingToken, pendingCookieOpts);
      res.redirect(`${frontendUrl}/auth/select-role`);
      return;
    }

    res.cookie(COOKIE_NAME, result.token, cookieOpts);
    res.redirect(frontendUrl);
  }),

  completeRegistration: asyncHandler(async (req, res) => {
    const { role } = CompleteRegistrationSchema.parse(req.body);

    const cookies = req.cookies as Record<string, string | undefined>;
    const pendingToken = cookies[PENDING_COOKIE_NAME];
    if (!pendingToken) throw new UnauthorizedError('No pending Google registration found');

    // Identity (email/name/googleId) comes only from the signed pending
    // token, never from the request body — the client cannot assert its own
    // email or role without a verified Google token backing it.
    const { email, name } = pendingRegistration.verify(pendingToken);
    res.clearCookie(PENDING_COOKIE_NAME);

    const { token, user } = await service.completeRegistration({ email, name, role });
    res.cookie(COOKIE_NAME, token, cookieOpts).status(201).json(user);
  }),
});
