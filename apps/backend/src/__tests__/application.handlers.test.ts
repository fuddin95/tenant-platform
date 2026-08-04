import request from 'supertest';
import { makeApplicationHandlers } from '../handlers/application.handlers';
import { makeApplicationRouter } from '../routes/applications';
import { createApp } from '../server';
import { ConflictError, ForbiddenError } from '../types/errors';
import type { ApplicationService } from '../services/application.service';
import type { PropertyService } from '../services/property.service';
import type { RequestHandler } from 'express';
import type { Application } from '@rental-trust/database';
import type { PublicProperty } from '../repositories/interfaces/IPropertyRepository';
import type { JwtPayload } from '../types/express';

const TENANT_ID = 'tenant-1';
const LANDLORD_ID = 'landlord-1';
const APPLICATION_ID = 'app-1';
const GRANT_ID = 'grant-1';

const publicProperty: PublicProperty = {
  id: 'prop-1',
  landlordId: LANDLORD_ID,
  address: '123 Main St',
  city: 'Toronto',
  rent: 2000,
  bedrooms: 2,
  landlordName: 'Test Landlord',
  requiredDocs: ['GOVERNMENT_ID'],
};

const mockApplication: Application = {
  id: APPLICATION_ID,
  tenantId: TENANT_ID,
  propertyId: 'prop-1',
  status: 'PENDING',
  submittedAt: new Date(),
  updatedAt: new Date(),
};

// requireAuth is mocked to set whatever `currentUser` currently points at,
// so a single mock can stand in for either role on routes that don't apply
// withTenantAuth/withLandlordAuth (i.e. GET /:id).
let currentUser: JwtPayload = { sub: TENANT_ID, role: 'TENANT', email: 'tenant@test.com' };

const makeApp = (
  appService: jest.Mocked<ApplicationService>,
  propService: jest.Mocked<PropertyService>,
  requireAuth: RequestHandler,
  withTenantAuth: RequestHandler,
  withLandlordAuth: RequestHandler,
) => {
  const handlers = makeApplicationHandlers(
    appService as unknown as ApplicationService,
    propService as unknown as PropertyService,
  );
  const applicationsRouter = makeApplicationRouter(handlers, requireAuth, withTenantAuth, withLandlordAuth);
  return createApp([{ path: '/api/applications', router: applicationsRouter }]);
};

describe('application handlers', () => {
  let mockAppService: jest.Mocked<ApplicationService>;
  let mockPropService: jest.Mocked<PropertyService>;
  let mockRequireAuth: jest.MockedFunction<RequestHandler>;
  let mockWithTenantAuth: jest.MockedFunction<RequestHandler>;
  let mockWithLandlordAuth: jest.MockedFunction<RequestHandler>;

  beforeEach(() => {
    currentUser = { sub: TENANT_ID, role: 'TENANT', email: 'tenant@test.com' };

    mockAppService = {
      submit: jest.fn(),
      listByTenant: jest.fn(),
      listByLandlord: jest.fn(),
      getForLandlord: jest.fn(),
      getForTenant: jest.fn(),
      updateStatus: jest.fn(),
    };
    mockPropService = {
      list: jest.fn(),
      create: jest.fn(),
      getById: jest.fn(),
      update: jest.fn(),
      getApplications: jest.fn(),
      getBySlug: jest.fn(),
    };

    mockRequireAuth = jest.fn((req, _res, next) => {
      req.user = currentUser;
      next();
    }) as jest.MockedFunction<RequestHandler>;
    mockWithTenantAuth = jest.fn((req, _res, next) => {
      req.user = { sub: TENANT_ID, role: 'TENANT', email: 'tenant@test.com' };
      next();
    }) as jest.MockedFunction<RequestHandler>;
    mockWithLandlordAuth = jest.fn((req, _res, next) => {
      req.user = { sub: LANDLORD_ID, role: 'LANDLORD', email: 'landlord@test.com' };
      next();
    }) as jest.MockedFunction<RequestHandler>;
  });

  const buildApp = () =>
    makeApp(mockAppService, mockPropService, mockRequireAuth, mockWithTenantAuth, mockWithLandlordAuth);

  describe('POST /api/applications', () => {
    const validBody = {
      applySlug: 'main-st-abc123',
      allowedDocs: ['GOVERNMENT_ID'],
      requiredDocs: ['GOVERNMENT_ID'],
      consentGiven: true,
    };

    it('resolves the property by slug and returns { applicationId, grantId }', async () => {
      mockPropService.getBySlug.mockResolvedValue(publicProperty);
      mockAppService.submit.mockResolvedValue({ applicationId: APPLICATION_ID, grantId: GRANT_ID });

      const res = await request(buildApp()).post('/api/applications').send(validBody);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ applicationId: APPLICATION_ID, grantId: GRANT_ID });
      expect(mockPropService.getBySlug).toHaveBeenCalledWith('main-st-abc123');
      expect(mockAppService.submit).toHaveBeenCalledWith({
        tenantId: TENANT_ID,
        propertyId: publicProperty.id,
        landlordId: publicProperty.landlordId,
        allowedDocs: ['GOVERNMENT_ID'],
        requiredDocs: ['GOVERNMENT_ID'],
      });
    });

    it('requires TENANT role — withTenantAuth is applied', async () => {
      mockPropService.getBySlug.mockResolvedValue(publicProperty);
      mockAppService.submit.mockResolvedValue({ applicationId: APPLICATION_ID, grantId: GRANT_ID });

      await request(buildApp()).post('/api/applications').send(validBody);

      expect(mockWithTenantAuth).toHaveBeenCalled();
      expect(mockWithLandlordAuth).not.toHaveBeenCalled();
    });

    it('returns 409 when the tenant has already applied (duplicate submission)', async () => {
      mockPropService.getBySlug.mockResolvedValue(publicProperty);
      mockAppService.submit.mockRejectedValue(new ConflictError('You have already applied to this property'));

      const res = await request(buildApp()).post('/api/applications').send(validBody);

      expect(res.status).toBe(409);
    });

    it('returns 400 when consentGiven is false', async () => {
      const res = await request(buildApp())
        .post('/api/applications')
        .send({ ...validBody, consentGiven: false });

      expect(res.status).toBe(400);
      expect(mockAppService.submit).not.toHaveBeenCalled();
      expect(mockPropService.getBySlug).not.toHaveBeenCalled();
    });

    it('returns 400 when consentGiven is missing', async () => {
      const { consentGiven: _omit, ...bodyWithoutConsent } = validBody;

      const res = await request(buildApp()).post('/api/applications').send(bodyWithoutConsent);

      expect(res.status).toBe(400);
      expect(mockAppService.submit).not.toHaveBeenCalled();
    });

    it('returns 400 when applySlug is missing', async () => {
      const { applySlug: _omit, ...bodyWithoutSlug } = validBody;

      const res = await request(buildApp()).post('/api/applications').send(bodyWithoutSlug);

      expect(res.status).toBe(400);
      expect(mockPropService.getBySlug).not.toHaveBeenCalled();
    });

    it('returns 400 when allowedDocs contains an invalid DocumentType', async () => {
      const res = await request(buildApp())
        .post('/api/applications')
        .send({ ...validBody, allowedDocs: ['NOT_A_REAL_DOC'] });

      expect(res.status).toBe(400);
      expect(mockAppService.submit).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/applications (landlord-wide)', () => {
    it('returns the landlord application list', async () => {
      mockAppService.listByLandlord.mockResolvedValue([]);

      const res = await request(buildApp()).get('/api/applications');

      expect(res.status).toBe(200);
      expect(mockAppService.listByLandlord).toHaveBeenCalledWith(LANDLORD_ID);
    });

    it('requires LANDLORD role — withLandlordAuth is applied', async () => {
      mockAppService.listByLandlord.mockResolvedValue([]);

      await request(buildApp()).get('/api/applications');

      expect(mockWithLandlordAuth).toHaveBeenCalled();
      expect(mockWithTenantAuth).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/applications/mine', () => {
    it('returns the tenant application list', async () => {
      mockAppService.listByTenant.mockResolvedValue([]);

      const res = await request(buildApp()).get('/api/applications/mine');

      expect(res.status).toBe(200);
      expect(mockAppService.listByTenant).toHaveBeenCalledWith(TENANT_ID);
    });

    it('requires TENANT role — withTenantAuth is applied', async () => {
      mockAppService.listByTenant.mockResolvedValue([]);

      await request(buildApp()).get('/api/applications/mine');

      expect(mockWithTenantAuth).toHaveBeenCalled();
      expect(mockWithLandlordAuth).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/applications/:id', () => {
    it('calls getForLandlord when the authenticated user is a LANDLORD', async () => {
      currentUser = { sub: LANDLORD_ID, role: 'LANDLORD', email: 'landlord@test.com' };
      mockAppService.getForLandlord.mockResolvedValue({ ...mockApplication, grant: null });

      const res = await request(buildApp()).get(`/api/applications/${APPLICATION_ID}`);

      expect(res.status).toBe(200);
      expect(mockAppService.getForLandlord).toHaveBeenCalledWith(APPLICATION_ID, LANDLORD_ID);
      expect(mockAppService.getForTenant).not.toHaveBeenCalled();
    });

    it('calls getForTenant when the authenticated user is a TENANT', async () => {
      currentUser = { sub: TENANT_ID, role: 'TENANT', email: 'tenant@test.com' };
      const { status: _status, ...tenantView } = mockApplication;
      mockAppService.getForTenant.mockResolvedValue(tenantView);

      const res = await request(buildApp()).get(`/api/applications/${APPLICATION_ID}`);

      expect(res.status).toBe(200);
      expect(mockAppService.getForTenant).toHaveBeenCalledWith(APPLICATION_ID, TENANT_ID);
      expect(mockAppService.getForLandlord).not.toHaveBeenCalled();
    });

    it('returns 403 when a tenant requests an application that is not theirs (Constitution Rule 1)', async () => {
      currentUser = { sub: 'other-tenant', role: 'TENANT', email: 'other@test.com' };
      mockAppService.getForTenant.mockRejectedValue(new ForbiddenError('Access denied'));

      const res = await request(buildApp()).get(`/api/applications/${APPLICATION_ID}`);

      expect(res.status).toBe(403);
    });

    it('returns 403 when a landlord requests an application for a property they do not own', async () => {
      currentUser = { sub: 'other-landlord', role: 'LANDLORD', email: 'other@test.com' };
      mockAppService.getForLandlord.mockRejectedValue(new ForbiddenError('Access denied'));

      const res = await request(buildApp()).get(`/api/applications/${APPLICATION_ID}`);

      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /api/applications/:id/status', () => {
    it('updates status and returns the updated application', async () => {
      mockAppService.updateStatus.mockResolvedValue({ ...mockApplication, status: 'REVIEWING' });

      const res = await request(buildApp())
        .patch(`/api/applications/${APPLICATION_ID}/status`)
        .send({ status: 'REVIEWING' });

      expect(res.status).toBe(200);
      expect(mockAppService.updateStatus).toHaveBeenCalledWith(APPLICATION_ID, LANDLORD_ID, 'REVIEWING');
    });

    it('requires LANDLORD role — withLandlordAuth is applied', async () => {
      mockAppService.updateStatus.mockResolvedValue(mockApplication);

      await request(buildApp())
        .patch(`/api/applications/${APPLICATION_ID}/status`)
        .send({ status: 'REVIEWING' });

      expect(mockWithLandlordAuth).toHaveBeenCalled();
      expect(mockWithTenantAuth).not.toHaveBeenCalled();
    });

    it('returns 400 for an invalid status value', async () => {
      const res = await request(buildApp())
        .patch(`/api/applications/${APPLICATION_ID}/status`)
        .send({ status: 'NOT_A_REAL_STATUS' });

      expect(res.status).toBe(400);
      expect(mockAppService.updateStatus).not.toHaveBeenCalled();
    });

    it('returns 403 when the landlord does not own the property on this application', async () => {
      mockAppService.updateStatus.mockRejectedValue(new ForbiddenError('Access denied'));

      const res = await request(buildApp())
        .patch(`/api/applications/${APPLICATION_ID}/status`)
        .send({ status: 'REVIEWING' });

      expect(res.status).toBe(403);
    });
  });
});
