import { createHash, randomUUID } from 'crypto';
import type { FactCategory } from '@rental-trust/database';
import type {
  IShareLinkRepository,
  ShareLinkSummary,
} from '../repositories/interfaces/IShareLinkRepository';
import { ForbiddenError, NotFoundError, ValidationError } from '../types/errors';

/**
 * Constitution Rule 2: the raw token is never stored. Only this digest is
 * persisted, so a database compromise does not hand over working share links.
 */
const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

export type CreateShareLinkInput = {
  recipientEmail: string;
  recipientName: string;
  relation: string;
  allowedFacts: FactCategory[];
  expiresAt: Date;
};

/** The raw token appears here and nowhere else, exactly once, at creation. */
export type CreateShareLinkResult = {
  id: string;
  token: string;
};

export type ShareLinkView = {
  id: string;
  recipientName: string;
  recipientEmail: string;
  allowedFacts: FactCategory[];
  expiresAt: Date;
  viewedAt: Date | null;
};

export type ValidateTokenResult =
  | { status: 'valid'; shareLink: ShareLinkView }
  | { status: 'not_found' }
  | { status: 'revoked' }
  | { status: 'expired' };

export type ShareLinkService = {
  listByTenant: (tenantId: string) => Promise<ShareLinkSummary[]>;
  create: (tenantId: string, input: CreateShareLinkInput) => Promise<CreateShareLinkResult>;
  revoke: (id: string, tenantId: string) => Promise<void>;
  validateToken: (
    token: string,
    observedIp: string,
    reportedClientIp?: string,
  ) => Promise<ValidateTokenResult>;
};

export const makeShareLinkService = (repo: IShareLinkRepository): ShareLinkService => ({
  listByTenant: (tenantId) => repo.findByTenant(tenantId),

  create: async (tenantId, input) => {
    // Rule 8 — time-bound by default. A null or past expiry is invalid.
    if (input.expiresAt <= new Date()) {
      throw new ValidationError('Expiry date must be in the future');
    }
    if (input.allowedFacts.length === 0) {
      throw new ValidationError('Select at least one fact category');
    }

    const token = randomUUID();

    const shareLink = await repo.create({
      tenantId,
      recipientEmail: input.recipientEmail,
      recipientName: input.recipientName,
      relation: input.relation,
      allowedFacts: input.allowedFacts,
      tokenHash: hashToken(token),
      expiresAt: input.expiresAt,
    });

    // Rule 3 — no event, no access.
    await repo.createEvent({
      shareLinkId: shareLink.id,
      eventType: 'LINK_CREATED',
      actorId: tenantId,
      actorType: 'TENANT',
      metadata: { allowedFacts: input.allowedFacts, recipientEmail: input.recipientEmail },
    });

    return { id: shareLink.id, token };
  },

  revoke: async (id, tenantId) => {
    const shareLink = await repo.findById(id);
    if (!shareLink) throw new NotFoundError('Share link not found');
    // Rule 1 — a tenant may only revoke their own links.
    if (shareLink.tenantId !== tenantId) throw new ForbiddenError('Access denied');
    // Revocation is idempotent-by-rejection: re-revoking is a client error, not
    // a silent no-op, so the UI can tell the difference.
    if (shareLink.revokedAt !== null) throw new ValidationError('Share link already revoked');

    // Rule 4 — immediate and absolute.
    await repo.revoke(id);
    await repo.createEvent({
      shareLinkId: id,
      eventType: 'LINK_REVOKED',
      actorId: tenantId,
      actorType: 'TENANT',
    });
  },

  validateToken: async (token, observedIp, reportedClientIp) => {
    // Public entry point. The token is a bearer credential, so every failure
    // mode below returns a coarse status and never reveals whether a hash
    // matched a real row beyond what the tenant's own UI already shows.
    const shareLink = await repo.findByTokenHash(hashToken(token));
    if (!shareLink) return { status: 'not_found' };

    // Rule 4 — revoked beats everything, checked before expiry.
    if (shareLink.revokedAt !== null) return { status: 'revoked' };

    if (shareLink.expiresAt <= new Date()) {
      // Record the transition once, so the audit trail shows when it lapsed
      // rather than silently reporting expiry on every later visit.
      if (shareLink.status !== 'EXPIRED') {
        await repo.markExpired(shareLink.id);
        await repo.createEvent({
          shareLinkId: shareLink.id,
          eventType: 'LINK_EXPIRED',
          actorId: 'system',
          actorType: 'SYSTEM',
        });
      }
      return { status: 'expired' };
    }

    // First view only — viewedAt answers "has the recipient opened this yet",
    // so it must not be overwritten on repeat visits.
    if (shareLink.viewedAt === null) {
      await repo.markViewed(shareLink.id);
    }

    // Rule 3 — every view is logged, including repeat views. actorId
    // 'anonymous' + SYSTEM records that no authenticated actor was present.
    await repo.createEvent({
      shareLinkId: shareLink.id,
      eventType: 'LINK_VIEWED',
      actorId: 'anonymous',
      actorType: 'SYSTEM',
      // Rule 9 — attribution must be honest about provenance. `ip` is what we
      // actually observed; when the Next server proxies this call that is the
      // Next server, not the visitor. `reportedClientIp` is whatever the caller
      // claimed and is NOT verified — /validate is public, so anyone can assert
      // one. Separate keys so the trail never presents a claim as an observation.
      metadata: { ip: observedIp, reportedClientIp: reportedClientIp ?? null },
    });

    return {
      status: 'valid',
      shareLink: {
        id: shareLink.id,
        recipientName: shareLink.recipientName,
        recipientEmail: shareLink.recipientEmail,
        allowedFacts: shareLink.allowedFacts,
        expiresAt: shareLink.expiresAt,
        viewedAt: shareLink.viewedAt,
      },
    };
  },
});
