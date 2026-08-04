import bcrypt from 'bcryptjs';
import { makeAuthService } from '../services/auth.service';
import { UnauthorizedError } from '../types/errors';
import type { ILandlordRepository, LandlordWithPersonalInfo } from '../repositories/interfaces/ILandlordRepository';
import type { ITenantRepository, TenantWithPersonalInfo } from '../repositories/interfaces/ITenantRepository';
import type { IProfileRepository } from '../repositories/interfaces/IProfileRepository';
import type { JwtService } from '../utils/jwt';

describe('makeAuthService', () => {
  const PASS = 'secret123';
  let authService: ReturnType<typeof makeAuthService>;
  let mockLandlordRepo: jest.Mocked<ILandlordRepository>;
  let mockTenantRepo: jest.Mocked<ITenantRepository>;
  let mockJwt: jest.Mocked<JwtService>;
  const mockProfileCreate = jest.fn();
  // Fixtures shaped like the repository's join output (Landlord/Tenant row
  // merged with PersonalInfo) — email/name no longer live on the Prisma
  // Landlord/Tenant models themselves (TICKET-037), only on this joined type.
  let landlord: LandlordWithPersonalInfo;
  let tenant: TenantWithPersonalInfo;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(PASS, 12);
    landlord = {
      id: 'landlord-1',
      email: 'landlord@example.com',
      name: 'Test Landlord',
      passwordHash,
      role: 'INDEPENDENT_LANDLORD',
      city: null,
      phone: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    tenant = {
      id: 'tenant-1',
      email: 'tenant@example.com',
      name: 'Test Tenant',
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  });

  beforeEach(() => {
    mockLandlordRepo = {
      findByEmail: jest.fn().mockResolvedValue(null),
      findById: jest.fn(),
      create: jest.fn(),
    };
    mockTenantRepo = {
      findByEmail: jest.fn().mockResolvedValue(null),
      findById: jest.fn(),
      create: jest.fn(),
    };
    mockJwt = {
      sign: jest.fn().mockReturnValue('signed-token'),
      verify: jest.fn(),
    };
    mockProfileCreate.mockReset().mockResolvedValue({ id: 'profile-1', tenantId: tenant?.id });

    authService = makeAuthService(
      mockLandlordRepo,
      mockTenantRepo,
      { create: mockProfileCreate } as unknown as IProfileRepository,
      mockJwt,
    );
  });

  it('registers a landlord and returns a signed JWT', async () => {
    mockLandlordRepo.create.mockResolvedValue(landlord);

    const { token, user } = await authService.register({
      email: landlord.email,
      name: landlord.name,
      password: PASS,
      role: 'LANDLORD',
    });

    expect(token).toBe('signed-token');
    expect(user).toMatchObject({ id: landlord.id, email: landlord.email, name: landlord.name, role: 'LANDLORD' });
    expect(mockLandlordRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: landlord.email, name: landlord.name }),
    );
    expect(mockJwt.sign).toHaveBeenCalledWith(
      expect.objectContaining({ sub: landlord.id, role: 'LANDLORD', email: landlord.email }),
    );
    expect(mockProfileCreate).not.toHaveBeenCalled();
  });

  it('registers a tenant, creates a profile shell, and returns a signed JWT', async () => {
    mockTenantRepo.create.mockResolvedValue(tenant);

    const { token, user } = await authService.register({
      email: tenant.email,
      name: tenant.name,
      password: PASS,
      role: 'TENANT',
    });

    expect(token).toBe('signed-token');
    expect(user).toMatchObject({ id: tenant.id, email: tenant.email, name: tenant.name, role: 'TENANT' });
    expect(mockTenantRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: tenant.email, name: tenant.name }),
    );
    expect(mockProfileCreate).toHaveBeenCalledWith(tenant.id);
    expect(mockJwt.sign).toHaveBeenCalledWith(
      expect.objectContaining({ sub: tenant.id, role: 'TENANT', email: tenant.email }),
    );
  });

  it('throws when registering with an already-used email', async () => {
    mockLandlordRepo.findByEmail.mockResolvedValue(landlord);

    await expect(
      authService.register({ email: landlord.email, name: 'Dup', password: PASS, role: 'LANDLORD' }),
    ).rejects.toThrow('already');
  });

  it('logs in a valid user and returns a signed JWT', async () => {
    mockLandlordRepo.findByEmail.mockResolvedValue(landlord);

    const { token, user } = await authService.login({ email: landlord.email, password: PASS });

    expect(token).toBe('signed-token');
    expect(user).toMatchObject({ id: landlord.id, email: landlord.email, role: 'LANDLORD' });
    expect(mockJwt.sign).toHaveBeenCalledWith(
      expect.objectContaining({ sub: landlord.id, role: 'LANDLORD' }),
    );
  });

  it('throws UnauthorizedError when password is wrong', async () => {
    mockLandlordRepo.findByEmail.mockResolvedValue(landlord);

    await expect(
      authService.login({ email: landlord.email, password: 'wrong-password' }),
    ).rejects.toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError when email is not registered', async () => {
    await expect(
      authService.login({ email: 'nobody@example.com', password: PASS }),
    ).rejects.toThrow(UnauthorizedError);
  });

  it('rejects password login for an account with a null passwordHash (Google-only account)', async () => {
    const googleLandlord: LandlordWithPersonalInfo = { ...landlord, passwordHash: null };
    mockLandlordRepo.findByEmail.mockResolvedValue(googleLandlord);

    await expect(
      authService.login({ email: googleLandlord.email, password: PASS }),
    ).rejects.toThrow(UnauthorizedError);
  });

  describe('resolveGoogleUser', () => {
    let profile: { email: string; name: string; googleId: string };

    beforeEach(() => {
      profile = { email: landlord.email, name: 'Google Name', googleId: 'google-sub-1' };
    });

    it('returns a signed JWT for an existing landlord', async () => {
      mockLandlordRepo.findByEmail.mockResolvedValue(landlord);

      const result = await authService.resolveGoogleUser(profile);

      expect(result).toMatchObject({
        token: 'signed-token',
        user: { id: landlord.id, role: 'LANDLORD' },
      });
      expect(mockJwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ sub: landlord.id, role: 'LANDLORD' }),
      );
    });

    it('returns a signed JWT for an existing tenant', async () => {
      mockTenantRepo.findByEmail.mockResolvedValue(tenant);

      const result = await authService.resolveGoogleUser({ ...profile, email: tenant.email });

      expect(result).toMatchObject({ token: 'signed-token', user: { id: tenant.id, role: 'TENANT' } });
    });

    it('signals role selection is required for an unknown email, without creating any account', async () => {
      const result = await authService.resolveGoogleUser(profile);

      expect(result).toEqual({
        requiresRoleSelection: true,
        email: profile.email,
        name: profile.name,
        googleId: profile.googleId,
      });
      expect(mockLandlordRepo.create).not.toHaveBeenCalled();
      expect(mockTenantRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('completeRegistration', () => {
    it('creates a landlord with a null passwordHash and returns a signed JWT', async () => {
      mockLandlordRepo.create.mockResolvedValue({ ...landlord, passwordHash: null });

      const { token, user } = await authService.completeRegistration({
        email: landlord.email,
        name: landlord.name,
        role: 'LANDLORD',
      });

      expect(token).toBe('signed-token');
      expect(user).toMatchObject({ id: landlord.id, role: 'LANDLORD' });
      expect(mockLandlordRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: landlord.email, passwordHash: null }),
      );
    });

    it('creates a tenant with a null passwordHash, creates a profile shell, and returns a signed JWT', async () => {
      mockTenantRepo.create.mockResolvedValue({ ...tenant, passwordHash: null });

      const { user } = await authService.completeRegistration({
        email: tenant.email,
        name: tenant.name,
        role: 'TENANT',
      });

      expect(user).toMatchObject({ id: tenant.id, role: 'TENANT' });
      expect(mockTenantRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: tenant.email, passwordHash: null }),
      );
      expect(mockProfileCreate).toHaveBeenCalledWith(tenant.id);
    });

    it('throws when the email was already registered in the meantime', async () => {
      mockLandlordRepo.findByEmail.mockResolvedValue(landlord);

      await expect(
        authService.completeRegistration({ email: landlord.email, name: landlord.name, role: 'LANDLORD' }),
      ).rejects.toThrow('already');
    });
  });
});
