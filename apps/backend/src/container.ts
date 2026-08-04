import type { RequestHandler, Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { Env } from './utils/env';
import { makeJwtService } from './utils/jwt';
import { makeS3Service } from './utils/s3';

// ── Repositories ─────────────────────────────────────────────────────────────
import { makeLandlordRepository } from './repositories/prisma/landlord.repository';
import { makeTenantRepository } from './repositories/prisma/tenant.repository';
import { makeProfileRepository } from './repositories/prisma/profile.repository';
import { makePropertyRepository } from './repositories/prisma/property.repository';
import { makeApplicationRepository } from './repositories/prisma/application.repository';
import { makeGrantRepository } from './repositories/prisma/grant.repository';
import { makeAuditRepository } from './repositories/prisma/audit.repository';
import { makeNotificationRepository } from './repositories/prisma/notification.repository';
import { makeDocumentRepository } from './repositories/prisma/document.repository';
import { makeReferenceRepository } from './repositories/prisma/reference.repository';
import { makeShareLinkRepository } from './repositories/prisma/shareLink.repository';

// ── Services ──────────────────────────────────────────────────────────────────
import { makeAuthService } from './services/auth.service';
import type { OAuthConfig } from './services/oauth.service';
import { makeOAuthService, makePendingRegistrationService } from './services/oauth.service';
import { makePropertyService } from './services/property.service';
import { makeApplicationService } from './services/application.service';
import { makeGrantService } from './services/grant.service';
import { makeDocumentService } from './services/document.service';
import { makeProfileService } from './services/profile.service';
import { makeNotificationService } from './services/notification.service';
import { makeShareLinkService } from './services/shareLink.service';

// ── Handlers ──────────────────────────────────────────────────────────────────
import { makeAuthHandlers } from './handlers/auth.handlers';
import { makePropertyHandlers } from './handlers/property.handlers';
import { makeApplicationHandlers } from './handlers/application.handlers';
import { makeGrantHandlers } from './handlers/grant.handlers';
import { makeDocumentHandlers } from './handlers/document.handlers';
import { makeProfileHandlers } from './handlers/profile.handlers';
import { makeNotificationHandlers } from './handlers/notification.handlers';
import { makeShareLinkHandlers } from './handlers/shareLink.handlers';

// ── Routers ───────────────────────────────────────────────────────────────────
import { makeAuthRouter } from './routes/auth';
import { makePropertyRouter } from './routes/properties';
import { makeApplicationRouter } from './routes/applications';
import { makeGrantRouter } from './routes/grants';
import { makeDocumentRouter } from './routes/documents';
import { makeProfileRouter } from './routes/profile';
import { makeNotificationRouter } from './routes/notifications';
import { makeShareLinkRouter } from './routes/shareLinks';

// ── Middleware ────────────────────────────────────────────────────────────────
import { makeRequireAuth } from './middleware/requireAuth';
import { requireRole } from './middleware/requireRole';

export type Container = {
  routers: { path: string; router: Router }[];
};

/**
 * Narrows the optional Google settings into a complete config, or null when the
 * provider is switched off. Written as a guard rather than a non-null assertion
 * so that a partially-filled set of credentials can never reach OAuth2Client.
 */
const readOAuthConfig = (env: Env): OAuthConfig | null => {
  const {
    GOOGLE_CLIENT_ID: clientId,
    GOOGLE_CLIENT_SECRET: clientSecret,
    GOOGLE_REDIRECT_URI: redirectUri,
  } = env;

  if (!env.OAUTH_ENABLED || !clientId || !clientSecret || !redirectUri) return null;
  return { clientId, clientSecret, redirectUri };
};

export const makeContainer = (db: PrismaClient, env: Env): Container => {
  // ── Infrastructure ──────────────────────────────────────────────────────────
  const jwt = makeJwtService(env.JWT_SECRET);
  const s3 = makeS3Service({
    region: env.AWS_REGION,
    bucket: env.AWS_S3_BUCKET,
    kmsKeyId: env.AWS_KMS_KEY_ID,
  });

  // ── Repositories ────────────────────────────────────────────────────────────
  const landlordRepo = makeLandlordRepository(db);
  const tenantRepo = makeTenantRepository(db);
  const profileRepo = makeProfileRepository(db);
  const propRepo = makePropertyRepository(db);
  const appRepo = makeApplicationRepository(db);
  const grantRepo = makeGrantRepository(db);
  const auditRepo = makeAuditRepository(db);
  const notifRepo = makeNotificationRepository(db);
  const documentRepo = makeDocumentRepository(db);
  const referenceRepo = makeReferenceRepository(db);
  const shareLinkRepo = makeShareLinkRepository(db);

  // ── Services ─────────────────────────────────────────────────────────────────
  const authService = makeAuthService(landlordRepo, tenantRepo, profileRepo, jwt);
  const oauthConfig = readOAuthConfig(env);
  const oauthService = oauthConfig ? makeOAuthService(oauthConfig) : null;
  // Derives its own signing key from JWT_SECRET so a pending-registration token
  // can never be replayed as an auth cookie (or vice versa).
  const pendingRegistration = makePendingRegistrationService(env.JWT_SECRET);
  const propertyService = makePropertyService(propRepo, appRepo);
  const appService = makeApplicationService(appRepo, grantRepo, auditRepo, notifRepo, propRepo);
  const grantService = makeGrantService(grantRepo, auditRepo, appRepo);
  const documentService = makeDocumentService(profileRepo, documentRepo, grantRepo, auditRepo, s3);
  const profileService = makeProfileService(profileRepo, referenceRepo);
  const notifService = makeNotificationService(notifRepo);
  const shareLinkService = makeShareLinkService(shareLinkRepo);

  // ── Middleware ────────────────────────────────────────────────────────────────
  const requireAuth = makeRequireAuth(jwt);

  const withTenantAuth: RequestHandler = (req, res, next) =>
    requireAuth(req, res, (err?: unknown) => {
      if (err) return next(err);
      requireRole('TENANT')(req, res, next);
    });

  const withLandlordAuth: RequestHandler = (req, res, next) =>
    requireAuth(req, res, (err?: unknown) => {
      if (err) return next(err);
      requireRole('LANDLORD')(req, res, next);
    });

  // ── Routers ───────────────────────────────────────────────────────────────────
  const routers: { path: string; router: Router }[] = [
    {
      path: '/api/v1/auth',
      router: makeAuthRouter(
        makeAuthHandlers(authService, oauthService, pendingRegistration, env.FRONTEND_URL),
        requireAuth,
      ),
    },
    {
      path: '/api/v1/properties',
      router: makePropertyRouter(makePropertyHandlers(propertyService), withLandlordAuth),
    },
    {
      path: '/api/v1/applications',
      router: makeApplicationRouter(
        makeApplicationHandlers(appService, propertyService),
        requireAuth,
        withTenantAuth,
        withLandlordAuth,
      ),
    },
    // grants router owns its own path segments (/grants, /applications/:id/grants) — mount at bare /api/v1
    { path: '/api/v1', router: makeGrantRouter(makeGrantHandlers(grantService), withTenantAuth) },
    {
      path: '/api/v1/documents',
      router: makeDocumentRouter(makeDocumentHandlers(documentService), withTenantAuth, withLandlordAuth),
    },
    { path: '/api/v1/profile', router: makeProfileRouter(makeProfileHandlers(profileService), withTenantAuth) },
    {
      path: '/api/v1/notifications',
      router: makeNotificationRouter(makeNotificationHandlers(notifService), requireAuth),
    },
    // share-links router owns a public /validate plus tenant-only routes
    {
      path: '/api/v1/share-links',
      router: makeShareLinkRouter(makeShareLinkHandlers(shareLinkService), withTenantAuth),
    },
  ];

  return { routers };
};
