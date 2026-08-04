import type { PrismaClient } from '@rental-trust/database';

// PersonalInfo has no Prisma `@relation` back to Landlord/Tenant — a single
// row is polymorphic (subjectId points at either a Tenant.id or a
// Landlord.id, disambiguated by subjectType), and Prisma cannot express a
// foreign key that targets two different models. Every repository that used
// to pull a display name off a nested `landlord`/`tenant` include now does
// that join itself, in application code, via these helpers.

// Batches a name lookup for a list of subject ids (Tenant.id or Landlord.id)
// into a single query, so list endpoints (applications, grants, properties)
// don't turn into an N+1 fan-out of PersonalInfo lookups.
export const fetchNamesBySubjectIds = async (
  db: PrismaClient,
  subjectIds: readonly string[],
): Promise<Map<string, string>> => {
  const uniqueIds = [...new Set(subjectIds)];
  if (uniqueIds.length === 0) return new Map();
  const rows = await db.personalInfo.findMany({
    where: { subjectId: { in: uniqueIds } },
    select: { subjectId: true, name: true },
  });
  return new Map(rows.map((row) => [row.subjectId, row.name] as const));
};

// A subject with no PersonalInfo row is a data-integrity bug, not a normal
// "not found" — Tenant/Landlord creation and PersonalInfo creation always
// happen together in a transaction (see tenant.repository.ts /
// landlord.repository.ts), so every existing subjectId must resolve to a
// name. Callers use this instead of a silent `?? ''` fallback so a schema
// drift or a bad manual DB edit fails loudly rather than showing a blank
// name in the UI.
export const requireName = (names: Map<string, string>, subjectId: string): string => {
  const name = names.get(subjectId);
  if (name === undefined) {
    throw new Error(`PersonalInfo missing for subject "${subjectId}" — data integrity violation`);
  }
  return name;
};
