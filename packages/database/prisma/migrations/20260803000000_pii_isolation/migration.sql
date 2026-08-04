-- TICKET-037: move PII (email, name, phone, city) off Landlord and Tenant
-- into a single dedicated PersonalInfo table, so PII lives in exactly one
-- gated, auditable place (Platform Constitution Rule 1).
--
-- This migration copies existing rows before dropping the old columns —
-- losing Landlord/Tenant emails would delete the ability to log in, so the
-- INSERT ... SELECT below runs first, and the DROP COLUMN statements run
-- last, only after every existing row has a PersonalInfo counterpart.

-- CreateTable
CREATE TABLE "PersonalInfo" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "subjectType" "ActorType" NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "city" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PersonalInfo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PersonalInfo_subjectId_key" ON "PersonalInfo"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "PersonalInfo_email_key" ON "PersonalInfo"("email");

-- CreateIndex
CREATE INDEX "PersonalInfo_email_idx" ON "PersonalInfo"("email");

-- Data migration: copy PII off Landlord into PersonalInfo.
-- PersonalInfo.id has no DB-level default (Prisma generates cuids
-- client-side only), so we synthesize a unique id per copied row here.
INSERT INTO "PersonalInfo" ("id", "subjectId", "subjectType", "email", "name", "phone", "city", "createdAt", "updatedAt")
SELECT
    substr(md5(random()::text || clock_timestamp()::text || "Landlord"."id"), 1, 25),
    "Landlord"."id",
    'LANDLORD',
    "Landlord"."email",
    "Landlord"."name",
    "Landlord"."phone",
    "Landlord"."city",
    "Landlord"."createdAt",
    "Landlord"."updatedAt"
FROM "Landlord";

-- Data migration: copy PII off Tenant into PersonalInfo.
INSERT INTO "PersonalInfo" ("id", "subjectId", "subjectType", "email", "name", "phone", "city", "createdAt", "updatedAt")
SELECT
    substr(md5(random()::text || clock_timestamp()::text || "Tenant"."id"), 1, 25),
    "Tenant"."id",
    'TENANT',
    "Tenant"."email",
    "Tenant"."name",
    NULL,
    NULL,
    "Tenant"."createdAt",
    "Tenant"."updatedAt"
FROM "Tenant";

-- DropIndex (Landlord PII columns are being removed, so their indexes go first)
DROP INDEX "Landlord_email_key";
DROP INDEX "Landlord_email_idx";

-- AlterTable
ALTER TABLE "Landlord" DROP COLUMN "email";
ALTER TABLE "Landlord" DROP COLUMN "name";
ALTER TABLE "Landlord" DROP COLUMN "city";
ALTER TABLE "Landlord" DROP COLUMN "phone";

-- DropIndex (Tenant PII columns are being removed, so their indexes go first)
DROP INDEX "Tenant_email_key";
DROP INDEX "Tenant_email_idx";

-- AlterTable
ALTER TABLE "Tenant" DROP COLUMN "email";
ALTER TABLE "Tenant" DROP COLUMN "name";
