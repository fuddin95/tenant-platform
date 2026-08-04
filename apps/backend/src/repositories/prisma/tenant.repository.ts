import type { PrismaClient, Tenant, PersonalInfo } from '@rental-trust/database';
import type { ITenantRepository, CreateTenantData, TenantWithPersonalInfo } from '../interfaces/ITenantRepository';

const toTenantWithPersonalInfo = (
  tenant: Tenant,
  info: Pick<PersonalInfo, 'email' | 'name'>,
): TenantWithPersonalInfo => ({ ...tenant, email: info.email, name: info.name });

export const makeTenantRepository = (db: PrismaClient): ITenantRepository => ({
  // Auth lookup: email is the login identifier and lives on PersonalInfo, so
  // the join starts there — find the PersonalInfo row by its unique email,
  // then load the matching Tenant by subjectId. A PersonalInfo row typed
  // TENANT with no matching Tenant would mean the two tables drifted apart
  // (they're always written together, see `create` below), so that case
  // throws rather than being treated as a normal "not found".
  findByEmail: async (email) => {
    const info = await db.personalInfo.findUnique({ where: { email } });
    if (!info || info.subjectType !== 'TENANT') return null;
    const tenant = await db.tenant.findUnique({ where: { id: info.subjectId } });
    if (!tenant) throw new Error(`Tenant ${info.subjectId} has PersonalInfo but no Tenant row`);
    return toTenantWithPersonalInfo(tenant, info);
  },

  findById: async (id) => {
    const [tenant, info] = await Promise.all([
      db.tenant.findUnique({ where: { id } }),
      db.personalInfo.findUnique({ where: { subjectId: id } }),
    ]);
    if (!tenant) return null;
    if (!info) throw new Error(`Tenant ${id} has no PersonalInfo row`);
    return toTenantWithPersonalInfo(tenant, info);
  },

  // Tenant and PersonalInfo are created together in a transaction so a
  // failure partway through never leaves an orphan Tenant with no PII or a
  // PersonalInfo row with no matching Tenant.
  create: (data: CreateTenantData) =>
    db.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({ data: { passwordHash: data.passwordHash } });
      const info = await tx.personalInfo.create({
        data: {
          subjectId: tenant.id,
          subjectType: 'TENANT',
          email: data.email,
          name: data.name,
        },
      });
      return toTenantWithPersonalInfo(tenant, info);
    }),
});
