import { makeApplicationRepository } from '../repositories/prisma/application.repository';
import type { PrismaClient } from '@rental-trust/database';

const now = new Date();
const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const past = new Date(Date.now() - 1000);

const mockDb = {
  application: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  property: {
    findUnique: jest.fn(),
  },
  personalInfo: {
    findMany: jest.fn(),
  },
} as unknown as PrismaClient;

const repo = makeApplicationRepository(mockDb);

beforeEach(() => {
  jest.clearAllMocks();
  // findByTenant/findByProperty/findByLandlord all join display names
  // through PersonalInfo now (TICKET-037) — default every test to an empty
  // result so tests that don't care about names don't have to mock it
  // explicitly (individual tests below override this where the name matters).
  (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([]);
});

describe('makeApplicationRepository', () => {
  describe('findByTenant', () => {
    it('returns ApplicationSummary with ACTIVE grantStatus, joining landlordName through PersonalInfo', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-1',
          property: {
            address: '100 King St W',
            unitNumber: '2501',
            landlordId: 'l1',
          },
          accessGrants: [{ revokedAt: null, expiresAt: future }],
          submittedAt: now,
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([
        { subjectId: 'l1', name: 'Dev Landlord' },
      ]);
      const result = await repo.findByTenant('t1');
      expect(mockDb.personalInfo.findMany).toHaveBeenCalledWith({
        where: { subjectId: { in: ['l1'] } },
        select: { subjectId: true, name: true },
      });
      expect(result[0].grantStatus).toBe('ACTIVE');
      expect(result[0].propertyAddress).toBe('100 King St W, Unit 2501');
      expect(result[0].landlordName).toBe('Dev Landlord');
    });

    it('returns REVOKED when grant has revokedAt set', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-2',
          property: { address: '1 Bay St', unitNumber: null, landlordId: 'l2' },
          accessGrants: [{ revokedAt: now, expiresAt: future }],
          submittedAt: now,
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([{ subjectId: 'l2', name: 'L' }]);
      const [result] = await repo.findByTenant('t1');
      expect(result.grantStatus).toBe('REVOKED');
    });

    it('returns EXPIRED when expiresAt is in the past', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-3',
          property: { address: '2 Front St', unitNumber: null, landlordId: 'l3' },
          accessGrants: [{ revokedAt: null, expiresAt: past }],
          submittedAt: now,
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([{ subjectId: 'l3', name: 'L' }]);
      const [result] = await repo.findByTenant('t1');
      expect(result.grantStatus).toBe('EXPIRED');
    });

    it('throws when a property has no matching PersonalInfo row (data integrity violation)', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-4',
          property: { address: '3 Queen St', unitNumber: null, landlordId: 'l4' },
          accessGrants: [],
          submittedAt: now,
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([]);
      await expect(repo.findByTenant('t1')).rejects.toThrow('PersonalInfo missing for subject');
    });
  });

  describe('findByProperty', () => {
    it('computes missingDocs from requiredDocs vs active tenant documents, joining tenantName through PersonalInfo', async () => {
      (mockDb.property.findUnique as jest.Mock).mockResolvedValue({
        requiredDocs: ['GOVERNMENT_ID', 'PROOF_OF_INCOME'],
      });
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-1',
          tenantId: 't1',
          tenant: {
            profile: {
              completionPercent: 50,
              documents: [{ type: 'GOVERNMENT_ID' }],
            },
          },
          submittedAt: now,
          status: 'PENDING',
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([
        { subjectId: 't1', name: 'Test Tenant' },
      ]);
      const result = await repo.findByProperty('prop-1');
      expect(mockDb.personalInfo.findMany).toHaveBeenCalledWith({
        where: { subjectId: { in: ['t1'] } },
        select: { subjectId: true, name: true },
      });
      expect(result[0].tenantName).toBe('Test Tenant');
      expect(result[0].missingDocs).toEqual(['PROOF_OF_INCOME']);
      expect(result[0].profileCompletion).toBe(50);
    });

    it('returns empty missingDocs when all required docs present', async () => {
      (mockDb.property.findUnique as jest.Mock).mockResolvedValue({
        requiredDocs: ['GOVERNMENT_ID'],
      });
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-1',
          tenantId: 't1',
          tenant: {
            profile: { completionPercent: 100, documents: [{ type: 'GOVERNMENT_ID' }] },
          },
          submittedAt: now,
          status: 'PENDING',
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([
        { subjectId: 't1', name: 'Test Tenant' },
      ]);
      const [result] = await repo.findByProperty('prop-1');
      expect(result.missingDocs).toHaveLength(0);
    });
  });

  describe('findByLandlord', () => {
    it('queries with ownership filtering in the WHERE clause, not fetch-then-filter', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([]);

      await repo.findByLandlord('landlord-1');

      const call = (mockDb.application.findMany as jest.Mock).mock.calls[0][0];
      expect(call.where).toEqual({ property: { landlordId: 'landlord-1' } });
    });

    it('issues a single findMany call regardless of how many properties the landlord owns', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-1',
          tenantId: 't1',
          property: { id: 'prop-1', address: '1 Bay St', unitNumber: null, city: 'Toronto', requiredDocs: ['GOVERNMENT_ID'] },
          tenant: { profile: { completionPercent: 50, documents: [] } },
          submittedAt: now,
          status: 'PENDING',
        },
        {
          id: 'app-2',
          tenantId: 't2',
          property: { id: 'prop-2', address: '2 Front St', unitNumber: '301', city: 'Toronto', requiredDocs: [] },
          tenant: { profile: null },
          submittedAt: now,
          status: 'PENDING',
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([
        { subjectId: 't1', name: 'Tenant One' },
        { subjectId: 't2', name: 'Tenant Two' },
      ]);

      const result = await repo.findByLandlord('landlord-1');

      expect(mockDb.application.findMany).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(2);
    });

    it('carries propertyId, propertyAddress (with unit folded in), propertyCity, and tenantName on each card', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-1',
          tenantId: 't1',
          property: { id: 'prop-1', address: '1 Bay St', unitNumber: '301', city: 'Toronto', requiredDocs: ['GOVERNMENT_ID'] },
          tenant: { profile: { completionPercent: 50, documents: [{ type: 'GOVERNMENT_ID' }] } },
          submittedAt: now,
          status: 'PENDING',
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([
        { subjectId: 't1', name: 'Tenant One' },
      ]);

      const [result] = await repo.findByLandlord('landlord-1');

      expect(result.propertyId).toBe('prop-1');
      expect(result.propertyAddress).toBe('1 Bay St, Unit 301');
      expect(result.propertyCity).toBe('Toronto');
      expect(result.tenantName).toBe('Tenant One');
      expect(result.missingDocs).toHaveLength(0);
    });

    it('computes missingDocs per-property, not from a single shared requiredDocs list', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'app-1',
          tenantId: 't1',
          property: { id: 'prop-1', address: '1 Bay St', unitNumber: null, city: 'Toronto', requiredDocs: ['GOVERNMENT_ID', 'PROOF_OF_INCOME'] },
          tenant: { profile: { completionPercent: 50, documents: [{ type: 'GOVERNMENT_ID' }] } },
          submittedAt: now,
          status: 'PENDING',
        },
        {
          id: 'app-2',
          tenantId: 't2',
          property: { id: 'prop-2', address: '2 Front St', unitNumber: null, city: 'Toronto', requiredDocs: ['CREDIT_REPORT'] },
          tenant: { profile: { completionPercent: 100, documents: [{ type: 'CREDIT_REPORT' }] } },
          submittedAt: now,
          status: 'PENDING',
        },
      ]);
      (mockDb.personalInfo.findMany as jest.Mock).mockResolvedValue([
        { subjectId: 't1', name: 'Tenant One' },
        { subjectId: 't2', name: 'Tenant Two' },
      ]);

      const result = await repo.findByLandlord('landlord-1');

      expect(result[0].missingDocs).toEqual(['PROOF_OF_INCOME']);
      expect(result[1].missingDocs).toHaveLength(0);
    });

    it('returns an empty array when the landlord has no applications', async () => {
      (mockDb.application.findMany as jest.Mock).mockResolvedValue([]);
      expect(await repo.findByLandlord('landlord-1')).toEqual([]);
    });
  });

  describe('existsByTenantAndProperty', () => {
    it('returns true when a record exists', async () => {
      (mockDb.application.count as jest.Mock).mockResolvedValue(1);
      expect(await repo.existsByTenantAndProperty('t1', 'p1')).toBe(true);
      expect(mockDb.application.count).toHaveBeenCalledWith({ where: { tenantId: 't1', propertyId: 'p1' } });
    });

    it('returns false when no record exists', async () => {
      (mockDb.application.count as jest.Mock).mockResolvedValue(0);
      expect(await repo.existsByTenantAndProperty('t1', 'p1')).toBe(false);
    });
  });
});
