import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { GrantHandlers } from '../handlers/grant.handlers';

export const makeGrantRouter = (
  handlers: GrantHandlers,
  withTenantAuth: RequestHandler,
): Router => {
  const router = Router({ mergeParams: true });
  // Apply withTenantAuth per-route so it does not intercept non-grant paths
  // when this router is mounted at the bare /api/v1 prefix.
  router.get('/grants', withTenantAuth, handlers.list);
  router.post('/applications/:applicationId/grants', withTenantAuth, handlers.create);
  router.delete('/applications/:applicationId/grants/:grantId', withTenantAuth, handlers.revoke);
  return router;
};
