import type { FactCategory, ShareLink, ShareLinkEventType, ActorType } from '@rental-trust/database';

export type CreateShareLinkData = {
  tenantId: string;
  recipientEmail: string;
  recipientName: string;
  relation: string;
  allowedFacts: FactCategory[];
  /** SHA-256 of the raw token. The raw token is NEVER persisted (Rule 2). */
  tokenHash: string;
  expiresAt: Date;
};

export type ShareLinkSummary = {
  id: string;
  recipientEmail: string;
  recipientName: string;
  relation: string;
  allowedFacts: FactCategory[];
  expiresAt: Date;
  viewedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
};

export type CreateShareLinkEventData = {
  shareLinkId: string;
  eventType: ShareLinkEventType;
  actorId: string;
  actorType: ActorType;
  metadata?: Record<string, unknown>;
};

export interface IShareLinkRepository {
  findByTenant(tenantId: string): Promise<ShareLinkSummary[]>;
  findById(id: string): Promise<ShareLink | null>;
  /** Lookup is by hash only — the raw token never reaches the database. */
  findByTokenHash(tokenHash: string): Promise<ShareLink | null>;
  create(data: CreateShareLinkData): Promise<ShareLink>;
  revoke(id: string): Promise<void>;
  markExpired(id: string): Promise<void>;
  markViewed(id: string): Promise<void>;
  /**
   * Append-only, mirroring IAuditRepository. No update, no delete — enforced at
   * the interface level so a caller cannot rewrite share-link history (Rule 3).
   */
  createEvent(data: CreateShareLinkEventData): Promise<void>;
}
