import type { PrismaClient, DocumentType } from '@rental-trust/database';
import type {
  IApplicationRepository,
  CreateApplicationData,
  ApplicationSummary,
  ApplicationCard,
  LandlordApplicationCard,
} from '../interfaces/IApplicationRepository';

const computeGrantStatus = (grant: {
  revokedAt: Date | null;
  expiresAt: Date;
}): 'ACTIVE' | 'EXPIRED' | 'REVOKED' => {
  if (grant.revokedAt) return 'REVOKED';
  if (grant.expiresAt <= new Date()) return 'EXPIRED';
  return 'ACTIVE';
};

const formatAddress = (address: string, unitNumber: string | null): string =>
  unitNumber ? `${address}, Unit ${unitNumber}` : address;

const computeMissingDocs = (
  requiredDocs: readonly DocumentType[],
  activeDocs: readonly DocumentType[],
): DocumentType[] => requiredDocs.filter((d) => !activeDocs.includes(d));

// Shared `include` for pulling the data an ApplicationCard is built from —
// used by both findByProperty and findByLandlord so the two stay in sync.
const cardTenantInclude = {
  tenant: {
    include: {
      profile: {
        include: {
          documents: { where: { replacedAt: null } as const, select: { type: true } },
        },
      },
    },
  },
} as const;

export const makeApplicationRepository = (db: PrismaClient): IApplicationRepository => ({
  findByTenant: async (tenantId): Promise<ApplicationSummary[]> => {
    const apps = await db.application.findMany({
      where: { tenantId },
      include: {
        property: { include: { landlord: { select: { name: true } } } },
        accessGrants: { orderBy: { grantedAt: 'desc' }, take: 1 },
      },
    });
    return apps.map((app) => {
      const grant = app.accessGrants[0];
      return {
        id: app.id,
        propertyAddress: formatAddress(app.property.address, app.property.unitNumber),
        landlordName: app.property.landlord.name,
        submittedAt: app.submittedAt,
        grantStatus: grant ? computeGrantStatus(grant) : 'EXPIRED',
      };
    });
  },

  findById: (id) => db.application.findUnique({ where: { id } }),

  findByProperty: async (propertyId): Promise<ApplicationCard[]> => {
    const property = await db.property.findUnique({
      where: { id: propertyId },
      select: { requiredDocs: true },
    });
    const requiredDocs: DocumentType[] = property?.requiredDocs ?? [];

    const apps = await db.application.findMany({
      where: { propertyId },
      include: cardTenantInclude,
    });

    return apps.map((app) => {
      const activeDocs = (app.tenant.profile?.documents ?? []).map((d) => d.type);
      return {
        id: app.id,
        tenantName: app.tenant.name,
        submittedAt: app.submittedAt,
        status: app.status,
        profileCompletion: app.tenant.profile?.completionPercent ?? 0,
        missingDocs: computeMissingDocs(requiredDocs, activeDocs),
      };
    });
  },

  // Single query, filtered on property.landlordId in the WHERE clause — this
  // is the landlord-wide counterpart to findByTenant, added so dashboard/
  // applicants pages stop fanning out one request per property (TEN-035
  // Gap 1). Never loop this over propertyIds from the service layer.
  findByLandlord: async (landlordId): Promise<LandlordApplicationCard[]> => {
    const apps = await db.application.findMany({
      where: { property: { landlordId } },
      include: {
        property: {
          select: { id: true, address: true, unitNumber: true, city: true, requiredDocs: true },
        },
        ...cardTenantInclude,
      },
    });

    return apps.map((app) => {
      const activeDocs = (app.tenant.profile?.documents ?? []).map((d) => d.type);
      return {
        id: app.id,
        propertyId: app.property.id,
        propertyAddress: formatAddress(app.property.address, app.property.unitNumber),
        propertyCity: app.property.city,
        tenantName: app.tenant.name,
        submittedAt: app.submittedAt,
        status: app.status,
        profileCompletion: app.tenant.profile?.completionPercent ?? 0,
        missingDocs: computeMissingDocs(app.property.requiredDocs, activeDocs),
      };
    });
  },

  create: (data: CreateApplicationData) => db.application.create({ data }),

  updateStatus: (id, status) => db.application.update({ where: { id }, data: { status } }),

  existsByTenantAndProperty: async (tenantId, propertyId): Promise<boolean> => {
    const count = await db.application.count({ where: { tenantId, propertyId } });
    return count > 0;
  },
});
