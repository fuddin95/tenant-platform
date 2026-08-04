import type { PrismaClient, Prisma } from '@prisma/client';
import type {
  IShareLinkRepository,
  ShareLinkSummary,
} from '../interfaces/IShareLinkRepository';

/** Derived, not stored — a row can be past its expiry without having been touched. */
const deriveStatus = (row: {
  revokedAt: Date | null;
  expiresAt: Date;
}): ShareLinkSummary['status'] => {
  if (row.revokedAt !== null) return 'REVOKED';
  if (row.expiresAt <= new Date()) return 'EXPIRED';
  return 'ACTIVE';
};

export const makeShareLinkRepository = (db: PrismaClient): IShareLinkRepository => ({
  findByTenant: async (tenantId) => {
    const rows = await db.shareLink.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
    // tokenHash is deliberately not selected into the summary — it is a
    // credential digest and has no business leaving the repository.
    return rows.map((row) => ({
      id: row.id,
      recipientEmail: row.recipientEmail,
      recipientName: row.recipientName,
      relation: row.relation,
      allowedFacts: row.allowedFacts,
      expiresAt: row.expiresAt,
      viewedAt: row.viewedAt,
      revokedAt: row.revokedAt,
      createdAt: row.createdAt,
      status: deriveStatus(row),
    }));
  },

  findById: (id) => db.shareLink.findUnique({ where: { id } }),

  findByTokenHash: (tokenHash) => db.shareLink.findUnique({ where: { tokenHash } }),

  create: (data) => db.shareLink.create({ data }),

  revoke: async (id): Promise<void> => {
    await db.shareLink.update({
      where: { id },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
  },

  markExpired: async (id): Promise<void> => {
    await db.shareLink.update({ where: { id }, data: { status: 'EXPIRED' } });
  },

  markViewed: async (id): Promise<void> => {
    await db.shareLink.update({ where: { id }, data: { viewedAt: new Date() } });
  },

  createEvent: async (data): Promise<void> => {
    await db.shareLinkEvent.create({
      data: {
        shareLinkId: data.shareLinkId,
        eventType: data.eventType,
        actorId: data.actorId,
        actorType: data.actorType,
        metadata: (data.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  },
});
