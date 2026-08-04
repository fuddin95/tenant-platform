import type { PrismaClient } from '@rental-trust/database';
import type {
  IGrantRepository,
  CreateGrantData,
  GrantWithContext,
  GrantSummary,
} from '../interfaces/IGrantRepository';
import { fetchNamesBySubjectIds, requireName } from './personalInfo.helpers';

const computeStatus = (grant: {
  revokedAt: Date | null;
  expiresAt: Date;
}): 'ACTIVE' | 'EXPIRED' | 'REVOKED' => {
  if (grant.revokedAt) return 'REVOKED';
  if (grant.expiresAt <= new Date()) return 'EXPIRED';
  return 'ACTIVE';
};

export const makeGrantRepository = (db: PrismaClient): IGrantRepository => ({
  findByTenant: async (tenantId): Promise<GrantSummary[]> => {
    const grants = await db.accessGrant.findMany({
      where: { application: { tenantId } },
      include: {
        application: {
          include: { property: true },
        },
      },
    });
    // Landlord names live in PersonalInfo (TICKET-037), joined here via
    // property.landlordId rather than a nested `landlord` include.
    const landlordNames = await fetchNamesBySubjectIds(
      db,
      grants.map((g) => g.application.property.landlordId),
    );
    return grants.map((g) => ({
      id: g.id,
      applicationId: g.applicationId,
      landlordName: requireName(landlordNames, g.application.property.landlordId),
      propertyAddress: g.application.property.address,
      grantedAt: g.grantedAt,
      expiresAt: g.expiresAt,
      allowedDocs: g.allowedDocs,
      status: computeStatus(g),
    }));
  },

  findById: (id): Promise<GrantWithContext | null> =>
    db.accessGrant.findUnique({
      where: { id },
      include: {
        application: {
          select: {
            tenantId: true,
            property: { select: { landlordId: true, address: true, city: true } },
          },
        },
      },
    }) as Promise<GrantWithContext | null>,

  findLatestByApplicationId: (applicationId): Promise<GrantWithContext | null> =>
    db.accessGrant.findFirst({
      // revokedAt is filtered here because a revoked grant is permanently dead
      // (Rule 4). Expiry deliberately is NOT filtered — checkGrantActive rejects
      // it, so an expired grant surfaces as "expired" rather than "no grant".
      where: { applicationId, revokedAt: null },
      orderBy: { grantedAt: 'desc' },
      include: {
        application: {
          select: {
            tenantId: true,
            property: { select: { landlordId: true, address: true, city: true } },
          },
        },
      },
    }) as Promise<GrantWithContext | null>,

  create: (data: CreateGrantData) => db.accessGrant.create({ data }),

  revoke: async (id, revokedBy): Promise<void> => {
    await db.accessGrant.update({ where: { id }, data: { revokedAt: new Date(), revokedBy } });
  },
});
