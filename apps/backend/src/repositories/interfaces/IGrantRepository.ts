import type { AccessGrant, DocumentType } from '@rental-trust/database';

export type CreateGrantData = {
  applicationId: string;
  expiresAt: Date;
  allowedDocs: DocumentType[];
};

export type GrantWithContext = AccessGrant & {
  application: {
    tenantId: string;
    property: { landlordId: string; address: string; city: string };
  };
};

export type GrantSummary = {
  id: string;
  // TEN-035 Gap 3: the real foreign key back to the owning Application, so
  // callers can join grants to applications directly instead of matching on
  // (propertyAddress, landlordName) — a heuristic that breaks the moment one
  // landlord lists two units at the same address. Tenant-facing data about
  // the tenant's own grants (Constitution Rule 6) — adding it exposes
  // nothing new.
  applicationId: string;
  landlordName: string;
  propertyAddress: string;
  grantedAt: Date;
  expiresAt: Date;
  allowedDocs: DocumentType[];
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
};

export interface IGrantRepository {
  findByTenant(tenantId: string): Promise<GrantSummary[]>;
  findById(id: string): Promise<GrantWithContext | null>;
  /**
   * Most recent non-revoked grant for an application. Callers must still run
   * `checkGrantActive` — this does not filter on expiry, so an expired grant is
   * returned and rejected by the guard rather than silently looking absent.
   */
  findLatestByApplicationId(applicationId: string): Promise<GrantWithContext | null>;
  create(data: CreateGrantData): Promise<AccessGrant>;
  revoke(id: string, revokedBy: string): Promise<void>;
}
