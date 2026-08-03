import bcrypt from 'bcryptjs';
import type { ILandlordRepository } from '../repositories/interfaces/ILandlordRepository';
import type { ITenantRepository } from '../repositories/interfaces/ITenantRepository';
import type { IProfileRepository } from '../repositories/interfaces/IProfileRepository';
import type { JwtService } from '../utils/jwt';
import type { Role } from '../types/express';
import { UnauthorizedError, ValidationError } from '../types/errors';

export type RegisterInput = {
  email: string;
  name: string;
  password: string;
  role: Role;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type SafeUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

export type AuthResult = { token: string; user: SafeUser };

// A verified-but-unrecognized Google identity: the caller must obtain a role
// (LANDLORD/TENANT) before an account can be created. Carries no credential —
// only server-verified identity data resolved from the Google ID token.
export type PendingGoogleRegistration = {
  requiresRoleSelection: true;
  email: string;
  name: string;
  googleId: string;
};

export type GoogleAuthResult = AuthResult | PendingGoogleRegistration;

export type CompleteRegistrationInput = {
  email: string;
  name: string;
  role: Role;
};

export type AuthService = {
  register: (input: RegisterInput) => Promise<AuthResult>;
  login: (input: LoginInput) => Promise<AuthResult>;
  getMe: (id: string, role: Role) => Promise<SafeUser>;
  // Resolves a Google-verified email to an existing account, or signals that
  // role selection is required for a brand-new identity (Constitution: no
  // account is created without an explicit, user-chosen role).
  resolveGoogleUser: (profile: { email: string; name: string; googleId: string }) => Promise<GoogleAuthResult>;
  // Creates the Landlord/Tenant row for a verified-but-new Google identity.
  // Mirrors `register` exactly, minus the password (passwordHash: null).
  completeRegistration: (input: CompleteRegistrationInput) => Promise<AuthResult>;
};

export const makeAuthService = (
  landlordRepo: ILandlordRepository,
  tenantRepo: ITenantRepository,
  profileRepo: IProfileRepository,
  jwt: JwtService,
): AuthService => {
  // Shared by register() and completeRegistration() — the only difference
  // between a password account and a Google account is whether passwordHash
  // is set. Everything else (entity creation, profile shell, JWT issuance)
  // must stay identical, per DRY and to avoid the two paths drifting apart.
  const createAccount = async (
    email: string,
    name: string,
    role: Role,
    passwordHash: string | null,
  ): Promise<AuthResult> => {
    if (role === 'LANDLORD') {
      const landlord = await landlordRepo.create({
        email,
        name,
        passwordHash,
        role: 'INDEPENDENT_LANDLORD',
      });
      const user: SafeUser = { id: landlord.id, email: landlord.email, name: landlord.name, role: 'LANDLORD' };
      return { token: jwt.sign({ sub: landlord.id, role: 'LANDLORD', email }), user };
    }

    const tenant = await tenantRepo.create({ email, name, passwordHash });
    await profileRepo.create(tenant.id);
    const user: SafeUser = { id: tenant.id, email: tenant.email, name: tenant.name, role: 'TENANT' };
    return { token: jwt.sign({ sub: tenant.id, role: 'TENANT', email }), user };
  };

  return {
    register: async ({ email, name, password, role }) => {
      const [existingLandlord, existingTenant] = await Promise.all([
        landlordRepo.findByEmail(email),
        tenantRepo.findByEmail(email),
      ]);
      if (existingLandlord || existingTenant) {
        throw new ValidationError('Email already registered');
      }

      const passwordHash = await bcrypt.hash(password, 12);
      return createAccount(email, name, role, passwordHash);
    },

    login: async ({ email, password }) => {
      const landlord = await landlordRepo.findByEmail(email);
      if (landlord) {
        if (!landlord.passwordHash) throw new UnauthorizedError('This account uses Google sign-in');
        const valid = await bcrypt.compare(password, landlord.passwordHash);
        if (!valid) throw new UnauthorizedError('Invalid credentials');
        const user: SafeUser = { id: landlord.id, email: landlord.email, name: landlord.name, role: 'LANDLORD' };
        return { token: jwt.sign({ sub: landlord.id, role: 'LANDLORD', email }), user };
      }

      const tenant = await tenantRepo.findByEmail(email);
      if (tenant) {
        if (!tenant.passwordHash) throw new UnauthorizedError('This account uses Google sign-in');
        const valid = await bcrypt.compare(password, tenant.passwordHash);
        if (!valid) throw new UnauthorizedError('Invalid credentials');
        const user: SafeUser = { id: tenant.id, email: tenant.email, name: tenant.name, role: 'TENANT' };
        return { token: jwt.sign({ sub: tenant.id, role: 'TENANT', email }), user };
      }

      throw new UnauthorizedError('Invalid credentials');
    },

    getMe: async (id, role) => {
      if (role === 'LANDLORD') {
        const landlord = await landlordRepo.findById(id);
        if (!landlord) throw new UnauthorizedError('User not found');
        const { passwordHash: _ph, role: _r, ...rest } = landlord;
        return { ...rest, role: 'LANDLORD' };
      }

      const tenant = await tenantRepo.findById(id);
      if (!tenant) throw new UnauthorizedError('User not found');
      const { passwordHash: _ph, ...rest } = tenant;
      return { ...rest, role: 'TENANT' };
    },

    resolveGoogleUser: async ({ email, name, googleId }) => {
      const [landlord, tenant] = await Promise.all([
        landlordRepo.findByEmail(email),
        tenantRepo.findByEmail(email),
      ]);

      if (landlord) {
        const user: SafeUser = { id: landlord.id, email: landlord.email, name: landlord.name, role: 'LANDLORD' };
        return { token: jwt.sign({ sub: landlord.id, role: 'LANDLORD', email }), user };
      }

      if (tenant) {
        const user: SafeUser = { id: tenant.id, email: tenant.email, name: tenant.name, role: 'TENANT' };
        return { token: jwt.sign({ sub: tenant.id, role: 'TENANT', email }), user };
      }

      // No existing account for this verified email — the caller must pick a
      // role before we create anything. We deliberately do not persist
      // anything here; nothing exists until completeRegistration runs.
      return { requiresRoleSelection: true, email, name, googleId };
    },

    completeRegistration: async ({ email, name, role }) => {
      const [existingLandlord, existingTenant] = await Promise.all([
        landlordRepo.findByEmail(email),
        tenantRepo.findByEmail(email),
      ]);
      if (existingLandlord || existingTenant) {
        throw new ValidationError('Email already registered');
      }

      // Google accounts never have a password — passwordHash stays null and
      // the password login path already rejects null-hash accounts.
      return createAccount(email, name, role, null);
    },
  };
};
