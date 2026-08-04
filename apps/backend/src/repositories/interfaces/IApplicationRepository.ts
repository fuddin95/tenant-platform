import type { Application, ApplicationStatus, DocumentType } from '@rental-trust/database';

export type CreateApplicationData = {
  tenantId: string;
  propertyId: string;
};

export type ApplicationSummary = {
  id: string;
  propertyAddress: string;
  landlordName: string;
  submittedAt: Date;
  grantStatus: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
};

export type ApplicationCard = {
  id: string;
  tenantName: string;
  submittedAt: Date;
  status: ApplicationStatus;
  profileCompletion: number;
  missingDocs: DocumentType[];
};

// Same shape as ApplicationCard, plus the property context a landlord-wide
// list needs so the client does not have to re-join against fetchProperties
// (TEN-035 Gap 1). propertyAddress already folds in unitNumber, matching
// ApplicationSummary's formatting for the tenant-facing equivalent.
export type LandlordApplicationCard = ApplicationCard & {
  propertyId: string;
  propertyAddress: string;
  propertyCity: string;
};

export interface IApplicationRepository {
  findByTenant(tenantId: string): Promise<ApplicationSummary[]>;
  findById(id: string): Promise<Application | null>;
  findByProperty(propertyId: string): Promise<ApplicationCard[]>;
  /**
   * All applications across every property owned by this landlord, in one
   * query. Ownership filtering happens in the WHERE clause (`property.landlordId`)
   * — never fetch-then-filter (Constitution Rule 1) — and callers must never
   * loop this over a list of properties, which would just move an N+1 fan-out
   * server-side.
   */
  findByLandlord(landlordId: string): Promise<LandlordApplicationCard[]>;
  create(data: CreateApplicationData): Promise<Application>;
  updateStatus(id: string, status: ApplicationStatus): Promise<Application>;
  existsByTenantAndProperty(tenantId: string, propertyId: string): Promise<boolean>;
}
