import { makeLandlordRepository } from '../repositories/prisma/landlord.repository';
import type { PrismaClient, Landlord, PersonalInfo } from '@rental-trust/database';

const landlord: Landlord = {
  id: 'l1',
  passwordHash: '$2b$12$hash',
  role: 'INDEPENDENT_LANDLORD',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const personalInfo: PersonalInfo = {
  id: 'pi1',
  subjectId: 'l1',
  subjectType: 'LANDLORD',
  email: 'landlord@example.com',
  name: 'Test Landlord',
  phone: '416-555-0100',
  city: 'Toronto',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockDb = {
  landlord: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  personalInfo: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  $transaction: jest.fn(),
} as unknown as PrismaClient;

const repo = makeLandlordRepository(mockDb);

beforeEach(() => jest.clearAllMocks());

describe('makeLandlordRepository', () => {
  describe('findByEmail', () => {
    it('joins through PersonalInfo by its unique email, then loads the Landlord by subjectId', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(personalInfo);
      (mockDb.landlord.findUnique as jest.Mock).mockResolvedValue(landlord);

      const result = await repo.findByEmail('landlord@example.com');

      expect(mockDb.personalInfo.findUnique).toHaveBeenCalledWith({
        where: { email: 'landlord@example.com' },
      });
      expect(mockDb.landlord.findUnique).toHaveBeenCalledWith({ where: { id: 'l1' } });
      expect(result).toEqual({
        ...landlord,
        email: 'landlord@example.com',
        name: 'Test Landlord',
        phone: '416-555-0100',
        city: 'Toronto',
      });
    });

    it('returns null when no PersonalInfo row matches the email', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await repo.findByEmail('nobody@example.com');
      expect(result).toBeNull();
      expect(mockDb.landlord.findUnique).not.toHaveBeenCalled();
    });

    it('returns null when the matching PersonalInfo row is a TENANT, not a LANDLORD', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue({
        ...personalInfo,
        subjectType: 'TENANT',
      });
      const result = await repo.findByEmail('landlord@example.com');
      expect(result).toBeNull();
      expect(mockDb.landlord.findUnique).not.toHaveBeenCalled();
    });

    it('throws when PersonalInfo exists but the Landlord row does not (data integrity violation)', async () => {
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(personalInfo);
      (mockDb.landlord.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(repo.findByEmail('landlord@example.com')).rejects.toThrow(
        'has PersonalInfo but no Landlord row',
      );
    });
  });

  describe('findById', () => {
    it('joins Landlord and PersonalInfo by id/subjectId', async () => {
      (mockDb.landlord.findUnique as jest.Mock).mockResolvedValue(landlord);
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(personalInfo);

      const result = await repo.findById('l1');

      expect(mockDb.landlord.findUnique).toHaveBeenCalledWith({ where: { id: 'l1' } });
      expect(mockDb.personalInfo.findUnique).toHaveBeenCalledWith({ where: { subjectId: 'l1' } });
      expect(result).toEqual({
        ...landlord,
        email: 'landlord@example.com',
        name: 'Test Landlord',
        phone: '416-555-0100',
        city: 'Toronto',
      });
    });

    it('returns null when not found', async () => {
      (mockDb.landlord.findUnique as jest.Mock).mockResolvedValue(null);
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(null);
      expect(await repo.findById('missing')).toBeNull();
    });

    it('throws when the Landlord row exists but has no PersonalInfo (data integrity violation)', async () => {
      (mockDb.landlord.findUnique as jest.Mock).mockResolvedValue(landlord);
      (mockDb.personalInfo.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(repo.findById('l1')).rejects.toThrow('has no PersonalInfo row');
    });
  });

  describe('create', () => {
    it('creates the Landlord and PersonalInfo rows together inside a transaction', async () => {
      (mockDb.$transaction as jest.Mock).mockImplementation(async (fn: (tx: unknown) => unknown) =>
        fn({
          landlord: { create: jest.fn().mockResolvedValue(landlord) },
          personalInfo: { create: jest.fn().mockResolvedValue(personalInfo) },
        }),
      );

      const data = {
        email: 'landlord@example.com',
        name: 'Test Landlord',
        passwordHash: '$2b$12$hash',
        role: 'INDEPENDENT_LANDLORD' as const,
      };
      const result = await repo.create(data);

      expect(mockDb.$transaction).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        ...landlord,
        email: 'landlord@example.com',
        name: 'Test Landlord',
        phone: '416-555-0100',
        city: 'Toronto',
      });
    });

    it('passes only passwordHash/role to Landlord.create — email/name go to PersonalInfo, not Landlord', async () => {
      const landlordCreate = jest.fn().mockResolvedValue(landlord);
      const personalInfoCreate = jest.fn().mockResolvedValue(personalInfo);
      (mockDb.$transaction as jest.Mock).mockImplementation(async (fn: (tx: unknown) => unknown) =>
        fn({ landlord: { create: landlordCreate }, personalInfo: { create: personalInfoCreate } }),
      );

      await repo.create({
        email: 'landlord@example.com',
        name: 'Test Landlord',
        passwordHash: '$2b$12$hash',
        role: 'INDEPENDENT_LANDLORD',
      });

      expect(landlordCreate).toHaveBeenCalledWith({
        data: { passwordHash: '$2b$12$hash', role: 'INDEPENDENT_LANDLORD' },
      });
      expect(personalInfoCreate).toHaveBeenCalledWith({
        data: {
          subjectId: landlord.id,
          subjectType: 'LANDLORD',
          email: 'landlord@example.com',
          name: 'Test Landlord',
        },
      });
    });
  });
});
