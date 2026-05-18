/**
 * E2E: Revocation blocks landlord access
 *
 * Full chain: HTTP → handler → service → repository → real Postgres
 * S3 is mocked to avoid AWS credential requirements in CI.
 */

// Mock S3 before any imports that trigger module loading
jest.mock('../utils/s3', () => ({
  makeS3Service: () => ({
    getPresignedPutUrl: jest.fn().mockResolvedValue('https://presigned-put-url'),
    getPresignedGetUrl: jest.fn().mockResolvedValue('https://presigned-get-url'),
  }),
}));

import { createTestApp, seedTestData, type TestApp, type SeedData } from './setup/test-app';

describe('E2E: Revocation blocks access', () => {
  let testApp: TestApp;
  let seed: SeedData;

  beforeAll(async () => {
    testApp = await createTestApp();
    seed = await seedTestData(testApp.db);
  });

  afterAll(async () => {
    await testApp.cleanup();
  });

  it('after tenant revokes grant, landlord gets 403 and ACCESS_REVOKED audit event exists', async () => {
    const { request, db } = testApp;

    // Step 1: Tenant submits application — auto-creates initial grant
    const submitRes = await request
      .post('/api/v1/applications')
      .set('Cookie', `token=${seed.tenantToken}`)
      .send({
        applySlug: seed.propertySlug,
        allowedDocs: ['GOVERNMENT_ID'],
        requiredDocs: ['GOVERNMENT_ID'],
        consentGiven: true,
      });

    expect(submitRes.status).toBe(201);
    const { applicationId, grantId } = submitRes.body;

    // Step 2: Tenant uploads a document to have a valid documentId
    const uploadUrlRes = await request
      .post('/api/v1/documents/upload-url')
      .set('Cookie', `token=${seed.tenantToken}`)
      .send({
        type: 'GOVERNMENT_ID',
        fileName: 'id.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 50000,
      });

    expect(uploadUrlRes.status).toBe(200);
    const { documentId } = uploadUrlRes.body;

    // Step 3: Tenant revokes the grant
    const revokeRes = await request
      .delete(`/api/v1/applications/${applicationId}/grants/${grantId}`)
      .set('Cookie', `token=${seed.tenantToken}`);

    expect(revokeRes.status).toBe(204);

    // Step 4: Landlord tries to view document — must be 403
    const viewUrlRes = await request
      .get(`/api/v1/documents/${documentId}/url?grantId=${grantId}`)
      .set('Cookie', `token=${seed.landlordToken}`);

    expect(viewUrlRes.status).toBe(403);

    // Step 5: Assert ACCESS_REVOKED audit event exists
    const revokeAudit = await db.auditEvent.findFirst({
      where: {
        accessGrantId: grantId,
        eventType: 'ACCESS_REVOKED',
        actorId: seed.tenantId,
        actorType: 'TENANT',
      },
    });

    expect(revokeAudit).not.toBeNull();
    expect(revokeAudit!.eventType).toBe('ACCESS_REVOKED');
  });
});
