/**
 * E2E: Document upload → grant → view → audit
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

describe('E2E: Document access flow', () => {
  let testApp: TestApp;
  let seed: SeedData;

  beforeAll(async () => {
    testApp = await createTestApp();
    seed = await seedTestData(testApp.db);
  });

  afterAll(async () => {
    await testApp.cleanup();
  });

  it('tenant gets upload URL → landlord views with grant → AuditEvent recorded', async () => {
    const { request, db } = testApp;

    // Step 1: Tenant submits application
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
    expect(applicationId).toBeTruthy();
    expect(grantId).toBeTruthy();

    // Step 2: Tenant gets a presigned upload URL
    const uploadUrlRes = await request
      .post('/api/v1/documents/upload-url')
      .set('Cookie', `token=${seed.tenantToken}`)
      .send({
        type: 'GOVERNMENT_ID',
        fileName: 'passport.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 100000,
      });

    expect(uploadUrlRes.status).toBe(200);
    expect(uploadUrlRes.body.uploadUrl).toBe('https://presigned-put-url');
    const { documentId } = uploadUrlRes.body;
    expect(documentId).toBeTruthy();

    // Step 3: Landlord requests view URL using the auto-created grant from submit
    const viewUrlRes = await request
      .get(`/api/v1/documents/${documentId}/url?grantId=${grantId}`)
      .set('Cookie', `token=${seed.landlordToken}`);

    expect(viewUrlRes.status).toBe(200);
    expect(viewUrlRes.body.url).toBe('https://presigned-get-url');

    // Step 4: Assert AuditEvent row exists with DOCUMENT_VIEWED
    const auditEvent = await db.auditEvent.findFirst({
      where: {
        accessGrantId: grantId,
        eventType: 'DOCUMENT_VIEWED',
        actorId: seed.landlordId,
        actorType: 'LANDLORD',
      },
    });

    expect(auditEvent).not.toBeNull();
    expect(auditEvent!.eventType).toBe('DOCUMENT_VIEWED');
    expect(auditEvent!.actorType).toBe('LANDLORD');
  });
});
