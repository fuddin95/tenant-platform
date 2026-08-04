import type { Tenant } from '@rental-trust/database';

export type CreateTenantData = {
  email: string;
  name: string;
  passwordHash: string | null;
};

// A Tenant row joined with its PersonalInfo (email/name) — PII lives in
// PersonalInfo (TICKET-037), but callers throughout the app (auth, JWT
// claims) still need email/name alongside the Tenant's own fields, so the
// repository returns this joined shape rather than making every caller do
// a second lookup.
export type TenantWithPersonalInfo = Tenant & {
  email: string;
  name: string;
};

export interface ITenantRepository {
  findByEmail(email: string): Promise<TenantWithPersonalInfo | null>;
  findById(id: string): Promise<TenantWithPersonalInfo | null>;
  create(data: CreateTenantData): Promise<TenantWithPersonalInfo>;
}
