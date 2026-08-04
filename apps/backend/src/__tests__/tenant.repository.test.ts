import { makeTenantRepository } from '../repositories/prisma/tenant.repository';
import type { PrismaClient, Tenant, PersonalInfo } from '@rental-trust/database';

const tenant: Tenant = {
  id: 't1',
  passwordHash: '$2b$12$hash',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const personalInfo: PersonalInfo = {
  id: 'pi1',
  subjectId: 't1',
  subjectType: 'TENANT',
  email: 'tenant@example.com',
  name: 'Test Tenant',
  phone: null,
  city: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockDb = {
  tenant: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  personalInfo: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  $transaction: jest.fn(),
} as unknown as PrismaClient;

const repo = makeTenantRepository(mockDb);

beforeEach(() => jest.clearAllMocks());

describe('makeTenantRepository', () => {
  describe('findByEmail', () => {
    it('joins through PersonalInfo by its unique email, then loads the Tenant by subjectId', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(personalInfo);
      (mockDb.tenant.findUnique as jest.Mock).mockResolvedValue(tenant);

      const result = await repo.findByEmail('tenant@example.com');

      expect(mockDb.personalInfo.findUnique).toHaveBeenCalledWith({
        where: { email: 'tenant@example.com' },
      });
      expect(mockDb.tenant.findUnique).toHaveBeenCalledWith({ where: { id: 't1' } });
      expect(result).toEqual({ ...tenant, email: 'tenant@example.com', name: 'Test Tenant' });
    });

    it('returns null when no PersonalInfo row matches the email', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await repo.findByEmail('nobody@example.com');
      expect(result).toBeNull();
      expect(mockDb.tenant.findUnique).not.toHaveBeenCalled();
    });

    it('returns null when the matching PersonalInfo row is a LANDLORD, not a TENANT', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue({
        ...personalInfo,
        subjectType: 'LANDLORD',
      });
      const result = await repo.findByEmail('tenant@example.com');
      expect(result).toBeNull();
      expect(mockDb.tenant.findUnique).not.toHaveBeenCalled();
    });

    it('throws when PersonalInfo exists but the Tenant row does not (data integrity violation)', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(personalInfo);
      (mockDb.tenant.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(repo.findByEmail('tenant@example.com')).rejects.toThrow(
        'has PersonalInfo but no Tenant row',
      );
    });
  });

  describe('findById', () => {
    it('joins Tenant and PersonalInfo by id/subjectId', async () => {
      (mockDb.tenant.findUnique as jest.Mock).mockResolvedValue(tenant);
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(personalInfo);

      const result = await repo.findById('t1');

      expect(mockDb.tenant.findUnique).toHaveBeenCalledWith({ where: { id: 't1' } });
      expect(mockDb.personalInfo.findUnique).toHaveBeenCalledWith({ where: { subjectId: 't1' } });
      expect(result).toEqual({ ...tenant, email: 'tenant@example.com', name: 'Test Tenant' });
    });

    it('returns null when not found', async () => {
      (mockDb.tenant.findUnique as jest.Mock).mockResolvedValue(null);
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(null);
      expect(await repo.findById('missing')).toBeNull();
    });

    it('throws when the Tenant row exists but has no PersonalInfo (data integrity violation)', async () => {
      (mockDb.tenant.findUnique as jest.Mock).mockResolvedValue(tenant);
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(repo.findById('t1')).rejects.toThrow('has no PersonalInfo row');
    });
  });

  describe('create', () => {
    it('creates the Tenant and PersonalInfo rows together inside a transaction', async () => {
      (mockDb.$transaction as jest.Mock).mockImplementation(async (fn: (tx: unknown) => unknown) =>
        fn({
          tenant: { create: jest.fn().mockResolvedValue(tenant) },
          personalInfo: { create: jest.fn().mockResolvedValue(personalInfo) },
        }),
      );

      const data = { email: 'tenant@example.com', name: 'Test Tenant', passwordHash: '$2b$12$hash' };
      const result = await repo.create(data);

      expect(mockDb.$transaction).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ ...tenant, email: 'tenant@example.com', name: 'Test Tenant' });
    });

    it('passes only passwordHash to Tenant.create — email/name go to PersonalInfo, not Tenant', async () => {
      const tenantCreate = jest.fn().mockResolvedValue(tenant);
      const personalInfoCreate = jest.fn().mockResolvedValue(personalInfo);
      (mockDb.$transaction as jest.Mock).mockImplementation(async (fn: (tx: unknown) => unknown) =>
        fn({ tenant: { create: tenantCreate }, personalInfo: { create: personalInfoCreate } }),
      );

      await repo.create({ email: 'tenant@example.com', name: 'Test Tenant', passwordHash: '$2b$12$hash' });

      expect(tenantCreate).toHaveBeenCalledWith({ data: { passwordHash: '$2b$12$hash' } });
      expect(personalInfoCreate).toHaveBeenCalledWith({
        data: {
          subjectId: tenant.id,
          subjectType: 'TENANT',
          email: 'tenant@example.com',
          name: 'Test Tenant',
        },
      });
    });
  });
});
