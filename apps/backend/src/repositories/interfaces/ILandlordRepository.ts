import type { Landlord, LandlordRole } from '@rental-trust/database';

export type CreateLandlordData = {
  email: string;
  name: string;
  passwordHash: string | null;
  role: LandlordRole;
};

// A Landlord row joined with its PersonalInfo (email/name/phone/city) — PII
// lives in PersonalInfo (TICKET-037), but callers throughout the app (auth,
// JWT claims) still need email/name alongside the Landlord's own fields, so
// the repository returns this joined shape rather than making every caller
// do a second lookup.
export type LandlordWithPersonalInfo = Landlord & {
  email: string;
  name: string;
  phone: string | null;
  city: string | null;
};

export interface ILandlordRepository {
  findByEmail(email: string): Promise<LandlordWithPersonalInfo | null>;
  findById(id: string): Promise<LandlordWithPersonalInfo | null>;
  create(data: CreateLandlordData): Promise<LandlordWithPersonalInfo>;
}
