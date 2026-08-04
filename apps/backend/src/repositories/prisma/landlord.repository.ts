import type { PrismaClient, Landlord, PersonalInfo } from '@rental-trust/database';
import type {
  ILandlordRepository,
  CreateLandlordData,
  LandlordWithPersonalInfo,
} from '../interfaces/ILandlordRepository';

const toLandlordWithPersonalInfo = (
  landlord: Landlord,
  info: Pick<PersonalInfo, 'email' | 'name' | 'phone' | 'city'>,
): LandlordWithPersonalInfo => ({
  ...landlord,
  email: info.email,
  name: info.name,
  phone: info.phone,
  city: info.city,
});

export const makeLandlordRepository = (db: PrismaClient): ILandlordRepository => ({
  // Auth lookup: email is the login identifier and lives on PersonalInfo, so
  // the join starts there — find the PersonalInfo row by its unique email,
  // then load the matching Landlord by subjectId. A PersonalInfo row typed
  // LANDLORD with no matching Landlord would mean the two tables drifted
  // apart (they're always written together, see `create` below), so that
  // case throws rather than being treated as a normal "not found".
  findByEmail: async (email) => {
    const info = await db.personalInfo.findUnique({ where: { email } });
    if (!info || info.subjectType !== 'LANDLORD') return null;
    const landlord = await db.landlord.findUnique({ where: { id: info.subjectId } });
    if (!landlord) throw new Error(`Landlord ${info.subjectId} has PersonalInfo but no Landlord row`);
    return toLandlordWithPersonalInfo(landlord, info);
  },

  findById: async (id) => {
    const [landlord, info] = await Promise.all([
      db.landlord.findUnique({ where: { id } }),
      db.personalInfo.findUnique({ where: { subjectId: id } }),
    ]);
    if (!landlord) return null;
    if (!info) throw new Error(`Landlord ${id} has no PersonalInfo row`);
    return toLandlordWithPersonalInfo(landlord, info);
  },

  // Landlord and PersonalInfo are created together in a transaction so a
  // failure partway through never leaves an orphan Landlord with no PII or a
  // PersonalInfo row with no matching Landlord.
  create: (data: CreateLandlordData) =>
    db.$transaction(async (tx) => {
      const landlord = await tx.landlord.create({ data: { passwordHash: data.passwordHash, role: data.role } });
      const info = await tx.personalInfo.create({
        data: {
          subjectId: landlord.id,
          subjectType: 'LANDLORD',
          email: data.email,
          name: data.name,
        },
      });
      return toLandlordWithPersonalInfo(landlord, info);
    }),
});
