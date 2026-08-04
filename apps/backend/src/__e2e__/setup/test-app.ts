import { PrismaClient } from '@rental-trust/database';
import supertest from 'supertest';
import { createApp } from '../../server';
import { makeContainer } from '../../container';
import { makeJwtService } from '../../utils/jwt';
import * as bcrypt from 'bcryptjs';

export type TestApp = {
  request: ReturnType<typeof supertest>;
  db: PrismaClient;
  cleanup: () => Promise<void>;
};

export type SeedData = {
  landlordId: string;
  landlordToken: string;
  tenantId: string;
  tenantToken: string;
  propertyId: string;
  propertySlug: string;
};

export const createTestApp = async (): Promise<TestApp> => {
  const db = new PrismaClient({ datasources: { db: { url: process.env.TEST_DATABASE_URL } } });

  const env = {
    PORT: '3001',
    DATABASE_URL: process.env.TEST_DATABASE_URL!,
    JWT_SECRET: 'test-secret-key-32-chars-minimum!!',
    AWS_REGION: 'ca-central-1',
    AWS_S3_BUCKET: 'test-bucket',
    AWS_KMS_KEY_ID: 'test-kms-key',
    AWS_ACCESS_KEY_ID: 'test-key-id',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
    FRONTEND_URL: 'http://localhost:3000',
    NODE_ENV: 'test',
  };

  const container = makeContainer(db, env as any);
  const app = createApp(container.routers);

  return {
    request: supertest(app),
    db,
    cleanup: async () => {
      // Delete in reverse dependency order
      await db.auditEvent.deleteMany();
      await db.accessGrant.deleteMany();
      await db.notification.deleteMany();
      await db.application.deleteMany();
      await db.document.deleteMany();
      await db.tenantReference.deleteMany();
      await db.profile.deleteMany();
      await db.property.deleteMany();
      await db.tenant.deleteMany();
      await db.landlord.deleteMany();
      // PersonalInfo (TICKET-037) has no FK relation to Tenant/Landlord —
      // it must be cleaned up explicitly rather than cascading.
      await db.personalInfo.deleteMany();
      await db.$disconnect();
    },
  };
};

export const seedTestData = async (db: PrismaClient): Promise<SeedData> => {
  const jwtSecret = 'test-secret-key-32-chars-minimum!!';

  // Create landlord — PII (email/name) lives in PersonalInfo, not on
  // Landlord itself (TICKET-037), so the two rows are created together.
  const landlordEmail = `landlord-${Date.now()}@test.com`;
  const landlordHashedPassword = await bcrypt.hash('password123', 10);
  const landlord = await db.landlord.create({
    data: { passwordHash: landlordHashedPassword },
  });
  await db.personalInfo.create({
    data: {
      subjectId: landlord.id,
      subjectType: 'LANDLORD',
      email: landlordEmail,
      name: 'Test Landlord',
    },
  });

  // Create tenant — same split as above.
  const tenantEmail = `tenant-${Date.now()}@test.com`;
  const tenantHashedPassword = await bcrypt.hash('password123', 10);
  const tenant = await db.tenant.create({
    data: { passwordHash: tenantHashedPassword },
  });
  await db.personalInfo.create({
    data: {
      subjectId: tenant.id,
      subjectType: 'TENANT',
      email: tenantEmail,
      name: 'Test Tenant',
    },
  });

  // Create tenant profile
  await db.profile.create({ data: { tenantId: tenant.id } });

  // Create property
  const property = await db.property.create({
    data: {
      landlordId: landlord.id,
      address: '123 Test Street',
      city: 'Toronto',
      rent: 2000,
      bedrooms: 2,
    },
  });

  // Generate JWT tokens for auth
  const jwt = makeJwtService(jwtSecret);
  const landlordToken = jwt.sign({ sub: landlord.id, role: 'LANDLORD', email: landlordEmail });
  const tenantToken = jwt.sign({ sub: tenant.id, role: 'TENANT', email: tenantEmail });

  return {
    landlordId: landlord.id,
    landlordToken,
    tenantId: tenant.id,
    tenantToken,
    propertyId: property.id,
    propertySlug: property.applySlug,
  };
};
