import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { ShareLinkHandlers } from '../handlers/shareLink.handlers';

export const makeShareLinkRouter = (
  handlers: ShareLinkHandlers,
  withTenantAuth: RequestHandler,
): Router => {
  const router = Router();

  // PUBLIC — the recipient of a share link is not a platform user.
  // POST, not GET, so the raw token travels in the body: requestContext logs
  // `${method} ${path}`, and a share token is a bearer credential that must not
  // be written to backend logs. Registered before the authenticated routes so
  // withTenantAuth is never applied to it.
  router.post('/validate', handlers.validate);

  // TENANT-only — tenants own their share links (Rule 1).
  router.get('/', withTenantAuth, handlers.list);
  router.post('/', withTenantAuth, handlers.create);
  router.delete('/:id', withTenantAuth, handlers.revoke);

  return router;
};
