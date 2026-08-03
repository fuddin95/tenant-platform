import request from 'supertest';
import { makeProfileHandlers } from '../handlers/profile.handlers';
import { makeProfileRouter } from '../routes/profile';
import { createApp } from '../server';
import { ForbiddenError, NotFoundError } from '../types/errors';
import type { ProfileService } from '../services/profile.service';
import type { RequestHandler } from 'express';
import type { Profile, TenantReference } from '@rental-trust/database';
import type { ProfileWithDocs } from '../repositories/interfaces/IProfileRepository';

// NOTE ON SCOPE (see final report for full discrepancy write-up):
// TICKET-018's original "Done when" describes 6 routes including an
// upload-url endpoint with DocumentType/mimeType validation. That validation
// (ALLOWED_MIME_TYPES allowlist + z.nativeEnum(DocumentType)) is implemented
// in handlers/document.handlers.ts instead and is already covered by
// document.handlers.test.ts ("returns 400 for invalid DocumentType" /
// "returns 400 for invalid mimeType"). handlers/profile.handlers.ts as
// shipped only exposes 3 routes: get, addReference, removeReference. This
// suite tests that real surface exhaustively.

const TENANT_ID = 'tenant-1';
const PROFILE_ID = 'profile-1';

const baseProfile: Profile = {
  id: PROFILE_ID,
  tenantId: TENANT_ID,
  completionPercent: 40,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const profileWithDocs: ProfileWithDocs = {
  ...baseProfile,
  documents: [],
  references: [],
};

const baseReference: TenantReference = {
  id: 'ref-1',
  profileId: PROFILE_ID,
  name: 'Jane Landlord',
  relationship: 'Previous landlord',
  phone: null,
  email: 'jane@example.com',
  createdAt: new Date(),
};

const makeApp = (service: jest.Mocked<ProfileService>, withTenantAuth: RequestHandler) => {
  const handlers = makeProfileHandlers(service as unknown as ProfileService);
  const profileRouter = makeProfileRouter(handlers, withTenantAuth);
  return createApp([{ path: '/api/profile', router: profileRouter }]);
};

describe('profile handlers', () => {
  let mockService: jest.Mocked<ProfileService>;
  let mockWithTenantAuth: jest.MockedFunction<RequestHandler>;

  beforeEach(() => {
    mockService = {
      getOrCreate: jest.fn(),
      addReference: jest.fn(),
      removeReference: jest.fn(),
    };
    mockWithTenantAuth = jest.fn((req, _res, next) => {
      req.user = { sub: TENANT_ID, role: 'TENANT', email: 'tenant@test.com' };
      next();
    }) as jest.MockedFunction<RequestHandler>;
  });

  describe('GET /api/profile', () => {
    it('returns 200 with the tenant profile', async () => {
      mockService.getOrCreate.mockResolvedValue(profileWithDocs);

      const res = await request(makeApp(mockService, mockWithTenantAuth)).get('/api/profile');

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: PROFILE_ID, tenantId: TENANT_ID });
      expect(mockService.getOrCreate).toHaveBeenCalledWith(TENANT_ID);
    });

    it('requires TENANT auth — withTenantAuth is applied', async () => {
      mockService.getOrCreate.mockResolvedValue(profileWithDocs);

      await request(makeApp(mockService, mockWithTenantAuth)).get('/api/profile');

      expect(mockWithTenantAuth).toHaveBeenCalled();
    });

    // Constitution Rule 2 + schema.prisma: storageKey is "NEVER returned to client
    // directly". The repository's `include: { documents: ... }` pulls whole Document
    // rows, so the key must be stripped at the HTTP boundary. The fixture above uses
    // an empty documents array, which never exercised this path.
    it('never returns the raw storageKey on documents', async () => {
      mockService.getOrCreate.mockResolvedValue({
        ...baseProfile,
        references: [],
        documents: [
          {
            id: 'doc-1',
            profileId: PROFILE_ID,
            type: 'GOVERNMENT_ID',
            storageKey: 'tenants/tenant-1/abc/passport.pdf',
            fileName: 'passport.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 512000,
            replacedAt: null,
            uploadedAt: new Date(),
          },
        ],
      } as ProfileWithDocs);

      const res = await request(makeApp(mockService, mockWithTenantAuth)).get('/api/profile');

      expect(res.status).toBe(200);
      expect(res.body.documents).toHaveLength(1);
      expect(res.body.documents[0]).not.toHaveProperty('storageKey');
      // The key must not survive anywhere in the serialised payload.
      expect(JSON.stringify(res.body)).not.toContain('tenants/tenant-1');
      // Non-sensitive document fields must still be present.
      expect(res.body.documents[0]).toMatchObject({ id: 'doc-1', fileName: 'passport.pdf' });
    });
  });

  describe('POST /api/profile/references', () => {
    const validBody = { name: 'Jane Landlord', relationship: 'Previous landlord', email: 'jane@example.com' };

    it('returns 201 with the created reference', async () => {
      mockService.addReference.mockResolvedValue(baseReference);

      const res = await request(makeApp(mockService, mockWithTenantAuth))
        .post('/api/profile/references')
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 'ref-1', name: 'Jane Landlord' });
      expect(mockService.addReference).toHaveBeenCalledWith(TENANT_ID, validBody);
    });

    it('returns 400 when required fields are missing', async () => {
      const res = await request(makeApp(mockService, mockWithTenantAuth))
        .post('/api/profile/references')
        .send({ relationship: 'Previous landlord' });

      expect(res.status).toBe(400);
      expect(mockService.addReference).not.toHaveBeenCalled();
    });

    it('returns 400 when email is not a valid email address', async () => {
      const res = await request(makeApp(mockService, mockWithTenantAuth))
        .post('/api/profile/references')
        .send({ ...validBody, email: 'not-an-email' });

      expect(res.status).toBe(400);
      expect(mockService.addReference).not.toHaveBeenCalled();
    });

    it('returns 403 when the reference limit has been reached', async () => {
      mockService.addReference.mockRejectedValue(new ForbiddenError('Reference limit of 3 reached'));

      const res = await request(makeApp(mockService, mockWithTenantAuth))
        .post('/api/profile/references')
        .send(validBody);

      expect(res.status).toBe(403);
    });

    it('returns 404 when the tenant has no profile yet', async () => {
      mockService.addReference.mockRejectedValue(new NotFoundError('Profile not found'));

      const res = await request(makeApp(mockService, mockWithTenantAuth))
        .post('/api/profile/references')
        .send(validBody);

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/profile/references/:id', () => {
    it('returns 204 on success', async () => {
      mockService.removeReference.mockResolvedValue(undefined);

      const res = await request(makeApp(mockService, mockWithTenantAuth)).delete('/api/profile/references/ref-1');

      expect(res.status).toBe(204);
      expect(mockService.removeReference).toHaveBeenCalledWith(TENANT_ID, 'ref-1');
    });

    it('returns 403 when the reference does not belong to this tenant (Constitution Rule 1)', async () => {
      mockService.removeReference.mockRejectedValue(new ForbiddenError('Access denied'));

      const res = await request(makeApp(mockService, mockWithTenantAuth)).delete('/api/profile/references/ref-1');

      expect(res.status).toBe(403);
    });
  });
});
