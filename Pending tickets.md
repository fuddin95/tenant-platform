# Pending Tickets

> **For automatic agents:** Pick the first `PENDING` ticket, set it to `IN_PROGRESS`, execute all steps from the plan, then mark it `DONE` before moving to the next.
> Implementation steps are in: `docs/superpowers/plans/2026-05-09-backend-implementation.md`
> Architecture spec is in: `docs/superpowers/specs/2026-04-29-backend-architecture-design.md`
> **Execute tickets in order — later tickets depend on earlier ones.**

---

## Phase A — Foundation

### TICKET-001 — Merge prerequisites + install dependencies + schema migration
**Status:** DONE  
**Plan section:** Phase A, Task 1  
**Summary:** Merge `feature/TEN-7-backend-scaffolding` and `feature/TEN-38-database-seed-script` into a new `feature/backend-implementation` branch. Install `jsonwebtoken`, `bcryptjs`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `cookie-parser`, `cors` and their types. Add `passwordHash String` to `Landlord` and `Tenant` in Prisma schema. Run migration and regenerate client.  
**Files:** `packages/database/prisma/schema.prisma`, `apps/backend/package.json`  
**Done when:** `npm run db:generate` succeeds and `npx tsc --noEmit` in `apps/backend` passes.

---

### TICKET-002 — Add `UnauthorizedError` + Express type augmentations
**Status:** DONE  
**Plan section:** Phase A, Task 2  
**Summary:** Add `UnauthorizedError` (HTTP 401) to the error hierarchy in `types/errors.ts`. Create `types/express.d.ts` with `Role`, `JwtPayload`, and the `Express.Request.user` augmentation so `req.user` is typed throughout the app.  
**Files:** `apps/backend/src/types/errors.ts`, `apps/backend/src/types/express.d.ts`  
**Done when:** `errors.test.ts` passes including the new `UnauthorizedError` test.

---

### TICKET-003 — Env validation + JWT service + S3 service
**Status:** DONE  
**Plan section:** Phase A, Task 3  
**Summary:** Create `utils/env.ts` (Zod schema validates all required env vars at startup — fails fast if any missing). Create `utils/jwt.ts` (`makeJwtService(secret)` factory returning `{ sign, verify }`). Create `utils/s3.ts` (`makeS3Service(config)` factory returning `{ getPresignedPutUrl, getPresignedGetUrl }` using `@aws-sdk/client-s3` v3 with SSE-KMS).  
**Files:** `apps/backend/src/utils/env.ts`, `apps/backend/src/utils/jwt.ts`, `apps/backend/src/utils/s3.ts`  
**Done when:** `jwt.test.ts` passes (sign/verify round-trip + tamper detection).

---

### TICKET-004 — Repository interfaces (all 8)
**Status:** DONE  
**Plan section:** Phase A, Task 4  
**Summary:** Create all 8 repository interfaces in `repositories/interfaces/`. Each interface defines the exact method signatures services will depend on. `IAuditRepository` exposes `create()` only — no `update`, no `delete` enforced at the interface level.  
**Files:**
- `ILandlordRepository.ts`, `ITenantRepository.ts`
- `IPropertyRepository.ts`, `IApplicationRepository.ts`
- `IProfileRepository.ts`, `IGrantRepository.ts`
- `IAuditRepository.ts`, `INotificationRepository.ts`

**Done when:** `npx tsc --noEmit` in `apps/backend` passes with all interfaces present.

---

### TICKET-005 — `requireAuth` + `requireRole` middleware
**Status:** DONE  
**Plan section:** Phase A, Task 5  
**Summary:** Create `middleware/requireAuth.ts` (`makeRequireAuth(jwtService)` — reads `req.cookies.token`, verifies JWT, attaches `req.user`, calls `next(UnauthorizedError)` if missing/invalid). Create `middleware/requireRole.ts` (`requireRole(role)` — curried, checks `req.user.role`, calls `next(ForbiddenError)` if mismatched).  
**Files:** `apps/backend/src/middleware/requireAuth.ts`, `apps/backend/src/middleware/requireRole.ts`  
**Done when:** `middleware.test.ts` passes — 5 tests covering valid token, missing cookie, invalid token, role match, role mismatch.

---

## Phase B — Prisma Repositories

### TICKET-006 — Landlord + Tenant Prisma repositories
**Status:** DONE  
**Plan section:** Phase B, Task 6  
**Summary:** Implement `makeLandlordRepository(db)` and `makeTenantRepository(db)` satisfying their interfaces. Methods: `findByEmail`, `findById`, `create`. `passwordHash` is stored but never selected in read responses that return to service layer — select it explicitly only in `findByEmail`/`findById` so auth service can compare it.  
**Files:** `apps/backend/src/repositories/prisma/landlord.repository.ts`, `apps/backend/src/repositories/prisma/tenant.repository.ts`  
**Done when:** Unit tests pass with a mocked `PrismaClient` asserting correct query construction.

---

### TICKET-007 — Property Prisma repository
**Status:** DONE  
**Plan section:** Phase B, Task 7  
**Summary:** Implement `makePropertyRepository(db)` satisfying `IPropertyRepository`. `findByLandlord` includes `_count: { select: { applications: true } }`. `findBySlug` includes landlord name but excludes landlordId. `create` auto-generates `applySlug` via `cuid()` server-side — never from client input.  
**Files:** `apps/backend/src/repositories/prisma/property.repository.ts`  
**Done when:** Unit tests pass asserting ownership filtering and slug generation.

---

### TICKET-008 — Application Prisma repository
**Status:** DONE  
**Plan section:** Phase B, Task 8  
**Summary:** Implement `makeApplicationRepository(db)` satisfying `IApplicationRepository`. `findByTenant` returns `ApplicationSummary[]` with computed `grantStatus` (ACTIVE/EXPIRED/REVOKED). `findByProperty` returns `ApplicationCard[]` with `profileCompletion` and `missingDocs`. `existsByTenantAndProperty` checks unique constraint before creation.  
**Files:** `apps/backend/src/repositories/prisma/application.repository.ts`  
**Done when:** Unit tests pass for tenant list, property list, duplicate check.

---

### TICKET-009 — Profile Prisma repository
**Status:** DONE  
**Plan section:** Phase B, Task 9  
**Summary:** Implement `makeProfileRepository(db)` satisfying `IProfileRepository`. Key methods: `addDocument` (creates `Document` row), `softDeleteDocument` (sets `replacedAt = now()`), `findActiveDocTypes` (returns distinct `type` values where `replacedAt IS NULL`), `updateCompletion` (writes `completionPercent`).  
**Files:** `apps/backend/src/repositories/prisma/profile.repository.ts`  
**Done when:** Unit tests pass for soft-delete, active doc types query.

---

### TICKET-010 — Grant + Audit + Notification Prisma repositories
**Status:** DONE  
**Plan section:** Phase B, Task 10  
**Summary:** Implement `makeGrantRepository(db)` (findByTenant with computed status, findById with full context, create, revoke). Implement `makeAuditRepository(db)` — `create()` only. Implement `makeNotificationRepository(db)` (findByRecipient, create, markRead). Audit repository must have no `update` or `delete` methods.  
**Files:** `apps/backend/src/repositories/prisma/grant.repository.ts`, `apps/backend/src/repositories/prisma/audit.repository.ts`, `apps/backend/src/repositories/prisma/notification.repository.ts`  
**Done when:** Unit tests pass; audit repository test confirms it has no update/delete methods.

---

## Phase C — Auth Domain

### TICKET-011 — Auth service + tests
**Status:** DONE  
**Plan section:** Phase C, Task 11  
**Summary:** Implement `makeAuthService(landlordRepo, tenantRepo, profileRepo, jwt)`. `register`: bcrypt hashes password (cost 12), creates Landlord or Tenant row, auto-creates Profile shell if TENANT, returns signed JWT. `login`: checks Landlord table first then Tenant, bcrypt compares, returns signed JWT. `getMe`: looks up user by id+role. Never returns `passwordHash`.  
**Files:** `apps/backend/src/services/auth.service.ts`  
**Done when:** 6 unit tests pass — register landlord, register tenant (creates profile), duplicate email throws, login valid, login wrong password throws `UnauthorizedError`, login unknown email throws `UnauthorizedError`.

---

### TICKET-012 — Auth handlers + routes + server wiring
**Status:** DONE  
**Plan section:** Phase C, Task 12  
**Summary:** Implement `makeAuthHandlers(service)` returning `{ register, login, logout, me }`. Each handler parses + validates request body (Zod), calls service, sets/clears httpOnly cookie (`token`, `HttpOnly`, `Secure`, `SameSite=strict`, 7-day `maxAge`). Create `routes/auth.ts` mounting the 4 handlers. Update `server.ts` to add `cookieParser()`, `cors({ origin: env.FRONTEND_URL, credentials: true })`, and mount auth router. Wire `requireAuth` into `/me` route only.  
**Files:** `apps/backend/src/handlers/auth.handlers.ts`, `apps/backend/src/routes/auth.ts`, `apps/backend/src/server.ts`  
**Done when:** Handler tests pass using supertest; `POST /api/auth/register` returns `{ id, email, name, role }` and sets cookie; `POST /api/auth/logout` clears cookie.

---

## Phase D — Properties Domain

### TICKET-013 — Property service + tests
**Status:** DONE  
**Plan section:** Phase D, Task 13  
**Summary:** Implement `makePropertyService(repo)`. `list(landlordId)` returns landlord's properties with `applicationCount`. `create(landlordId, data)` delegates to repo (slug generated in repo). `getById(id, landlordId)` throws `ForbiddenError` if `property.landlordId !== landlordId`. `update(id, landlordId, data)` same ownership check. `getApplications(propertyId, landlordId)` same check then returns `ApplicationCard[]`. `getBySlug(slug)` returns public fields — no auth check.  
**Files:** `apps/backend/src/services/property.service.ts`  
**Done when:** 6 unit tests pass — list filters by landlord, getById ownership check, update ownership check, getBySlug returns public shape.

---

### TICKET-014 — Property handlers + routes
**Status:** DONE  
**Plan section:** Phase D, Task 14  
**Summary:** Implement `makePropertyHandlers(service)` returning `{ list, create, getById, update, getApplications }`. Validate `POST` body with Zod (`address`, `city`, `rent`, `bedrooms`, `requiredDocs`). Validate `PATCH` body (all fields optional). Create `routes/properties.ts` with `withLandlordAuth` applied to all private routes. Add public `GET /api/apply/:slug` (no auth).  
**Files:** `apps/backend/src/handlers/property.handlers.ts`, `apps/backend/src/routes/properties.ts`  
**Done when:** Supertest tests pass — 6 routes, ownership 403, 404 on missing slug.

---

## Phase E — Applications Domain

### TICKET-015 — Application service + tests
**Status:** DONE  
**Plan section:** Phase E, Task 15  
**Summary:** Implement `makeApplicationService(appRepo, grantRepo, auditRepo, notifRepo)`. `submit(tenantId, propertyId, allowedDocs)` runs full side-effect chain: duplicate check → create Application → create AccessGrant (expires in 7 days) → write `APPLICATION_SUBMITTED` AuditEvent → write `ACCESS_GRANTED` AuditEvent → create `APPLICATION_RECEIVED` Notification (landlord) → create `MISSING_DOCUMENTS` Notification (tenant) if any required docs absent. `listByTenant(tenantId)` omits internal `status`. `getById` returns role-shaped response.  
**Files:** `apps/backend/src/services/application.service.ts`  
**Done when:** 5 unit tests pass — submit creates all records, submit throws on duplicate, submit creates missing-docs notification when docs absent, tenant list omits status, landlord response includes status.

---

### TICKET-016 — Application handlers + routes
**Status:** DONE  
**Plan section:** Phase E, Task 16  
**Summary:** Implement `makeApplicationHandlers(appService, propService)` — handler for `POST /api/applications` resolves `applySlug` to `propertyId` via `propService.getBySlug()` before calling `appService.submit()`. Validate request body (io-ts `ConsentTrue` brand for `consentGiven`). Create `routes/applications.ts` — TENANT auth on submit/list, both roles on getById, LANDLORD auth on status update.  
**Files:** `apps/backend/src/handlers/application.handlers.ts`, `apps/backend/src/routes/applications.ts`  
**Done when:** Supertest tests pass — submit returns `{ applicationId, grantId }`, duplicate returns 409, missing consent returns 400.

---

## Phase F — Profile Domain

### TICKET-017 — Profile service + tests
**Status:** DONE  
**Plan section:** Phase F, Task 17  
**Summary:** Implement `makeProfileService(profileRepo, s3)`. `getByTenantId` returns profile without `storageKey` in documents. `getUploadUrl(tenantId, type, fileName, mimeType, sizeBytes)` generates an S3 key (`profiles/{tenantId}/{type}/{uuid}`), pre-creates Document row, returns `{ uploadUrl, documentId }`. `confirmUpload(documentId, tenantId)` verifies ownership, recalculates and saves `completionPercent`. `deleteDocument(documentId, tenantId)` ownership check then soft-delete + recalculate. `addReference` / `deleteReference` with ownership checks. `computeCompletion` pure function: unique active doc types + `REFERENCE_CONTACT` covered if reference count > 0, out of 6 total types.  
**Files:** `apps/backend/src/services/profile.service.ts`  
**Done when:** 7 unit tests pass — getByTenantId strips storageKey, getUploadUrl returns correct key format, confirmUpload recalculates completion, deleteDocument soft-deletes, completion formula covers 0%/partial/100%.

---

### TICKET-018 — Profile handlers + routes
**Status:** DONE  
**Plan section:** Phase F, Task 18  
**Summary:** Implement `makeProfileHandlers(service)`. Validate upload-url request (type must be a valid `DocumentType` enum value, mimeType allowlist: `image/jpeg`, `image/png`, `application/pdf`). Create `routes/profile.ts` with `withTenantAuth` on all routes.  
**Files:** `apps/backend/src/handlers/profile.handlers.ts`, `apps/backend/src/routes/profile.ts`  
**Done when:** Supertest tests pass — 6 routes, invalid doc type returns 400, invalid mimeType returns 400.

---

## Phase G — Access Control

### TICKET-019 — Grant service + tests + routes
**Status:** DONE  
**Plan section:** Phase G, Task 19  
**Summary:** Implement `makeGrantService(grantRepo, auditRepo)`. `listByTenant(tenantId)` returns grants with computed `status` (ACTIVE/EXPIRED/REVOKED). `revoke(grantId, tenantId)` verifies `grant.application.tenantId === tenantId` (throws `ForbiddenError` if not), sets `revokedAt`, writes `ACCESS_REVOKED` AuditEvent. Create `routes/grants.ts` with `withTenantAuth`.  
**Files:** `apps/backend/src/services/grant.service.ts`, `apps/backend/src/handlers/grant.handlers.ts`, `apps/backend/src/routes/grants.ts`  
**Done when:** 3 unit tests pass — list includes status, revoke writes AuditEvent, revoke throws ForbiddenError if wrong tenant.

---

### TICKET-020 — Document service + tests + routes
**Status:** DONE  
**Plan section:** Phase G, Task 20  
**Summary:** Implement `makeDocumentService(profileRepo, grantRepo, auditRepo, s3)`. `getViewUrl(documentId, grantId, landlordId)` runs the full 7-step constitution guard chain: (1) fetch grant, (2) `checkGrantActive` — throws `ForbiddenError` if revoked or expired, (3) verify `document.type` in `grant.allowedDocs`, (4) verify `grant.application.property.landlordId === landlordId`, (5) generate presigned GET URL (max 1hr), (6) write `DOCUMENT_VIEWED` AuditEvent with `metadata: { documentType }`. Returns `{ url, expiresAt }`.  
**Files:** `apps/backend/src/services/document.service.ts`, `apps/backend/src/handlers/document.handlers.ts`, `apps/backend/src/routes/documents.ts`  
**Done when:** 6 unit tests pass — revoked grant throws, expired grant throws, wrong doc type throws, wrong landlord throws, success returns presigned URL + writes AuditEvent.

---

### TICKET-021 — Notification service + routes
**Status:** DONE  
**Plan section:** Phase G, Task 21  
**Summary:** Implement `makeNotificationService(notifRepo)`. `listForRecipient(recipientId)` returns notifications filtered to that recipient. `markRead(notificationId, recipientId)` verifies `notification.recipientId === recipientId` (throws `ForbiddenError` if not), then marks read. Create `routes/notifications.ts` with `requireAuth` (both roles can receive notifications).  
**Files:** `apps/backend/src/services/notification.service.ts`, `apps/backend/src/handlers/notification.handlers.ts`, `apps/backend/src/routes/notifications.ts`  
**Done when:** 2 unit tests pass — list filters to recipient, markRead ownership check.

---

## Phase H — Wiring

### TICKET-022 — Composition root + route mounting
**Status:** DONE  
**Plan section:** Phase H, Task 22  
**Summary:** Rewrite `apps/backend/src/index.ts` as the full DI composition root: instantiate all repositories → services → pass to route factories → mount on app. Update `apps/backend/src/server.ts` to accept an array of routers, add `cookieParser()` and `cors({ origin, credentials: true })` globally. Move `requestLogger` and `errorHandler` from old `middleware.ts` to `middleware/requestLogger.ts` and `middleware/errorHandler.ts`. Wire `makeRequireAuth(jwt)` as an injectable factory passed into routes that need it.  
**Files:** `apps/backend/src/index.ts`, `apps/backend/src/server.ts`, `apps/backend/src/routes/index.ts`, `apps/backend/src/middleware/requestLogger.ts`, `apps/backend/src/middleware/errorHandler.ts`  
**Done when:** `npm run dev` in `apps/backend` starts without errors; `GET /api/health` returns `{ status: "ok" }`; `POST /api/auth/register` works end-to-end.

---

## Phase I — Next.js Frontend Cleanup

### TICKET-023 — Remove NextAuth + rewire Next.js to Express backend
**Status:** IN PROGRESS  
**Plan section:** Phase I, Task 23  
**Summary:** Remove NextAuth from `apps/web`. Delete `apps/web/src/lib/auth.ts` and `apps/web/src/auth.ts`. Replace `apps/web/src/middleware.ts` role-guard logic with cookie-presence check only (if `token` cookie absent → redirect to `/auth/signin`). Rewrite `apps/web/src/lib/api.ts` as a `fetch` wrapper with `credentials: 'include'` and base URL pointing to the Express backend. Replace `apps/web/src/lib/actions/auth.ts` NextAuth calls with `POST /api/auth/login` and `POST /api/auth/logout` calls to Express. Uninstall `next-auth` from `apps/web`.  
**Files:** `apps/web/src/middleware.ts`, `apps/web/src/lib/api.ts`, `apps/web/src/lib/actions/auth.ts`  
**Done when:** `npm run typecheck` passes in `apps/web`; signin form posts to Express; signout clears cookie; protected routes redirect unauthenticated users.

---

## Ticket Summary

| Ticket | Phase | Status |
|--------|-------|--------|
| TICKET-001 | A — Foundation | DONE |
| TICKET-002 | A — Foundation | DONE |
| TICKET-003 | A — Foundation | DONE |
| TICKET-004 | A — Foundation | DONE |
| TICKET-005 | A — Foundation | DONE |
| TICKET-006 | B — Repositories | DONE |
| TICKET-007 | B — Repositories | DONE |
| TICKET-008 | B — Repositories | DONE |
| TICKET-009 | B — Repositories | DONE |
| TICKET-010 | B — Repositories | DONE |
| TICKET-011 | C — Auth | DONE |
| TICKET-012 | C — Auth | DONE |
| TICKET-013 | D — Properties | DONE |
| TICKET-014 | D — Properties | DONE |
| TICKET-015 | E — Applications | DONE |
| TICKET-016 | E — Applications | DONE |
| TICKET-017 | F — Profile | DONE |
| TICKET-018 | F — Profile | DONE |
| TICKET-019 | G — Access Control | DONE |
| TICKET-020 | G — Access Control | DONE |
| TICKET-021 | G — Access Control | DONE |
| TICKET-022 | H — Wiring | DONE |
| TICKET-023 | I — Next.js Cleanup | DONE (split into 025-029) |

---

## Status Audit — 2026-08-03

Statuses above were re-verified against the codebase, not taken on trust. Phases D–H
were all marked PENDING but were in fact implemented. Four tickets ship working code
with **zero tests**, so they fail their own "Done when" criteria and are marked
`IMPL — TESTS MISSING` rather than DONE:

| Ticket | Implementation | Required tests | Present |
|--------|----------------|----------------|---------|
| TICKET-016 | `handlers/application.handlers.ts` | supertest: submit/duplicate 409/missing consent 400 | ❌ |
| TICKET-017 | `services/profile.service.ts` | 7 unit tests incl. completion formula | ❌ |
| TICKET-018 | `handlers/profile.handlers.ts` | 6 routes, invalid type/mimeType 400 | ❌ |
| TICKET-021 | `services/notification.service.ts` | 2 unit tests incl. markRead ownership | ❌ |

Baseline at audit time: 153 backend + 30 web + 19 database tests passing;
typecheck and lint clean across all workspaces.

---

## Phase J — Frontend Migration to Express Backend

### TICKET-024 — Close the backend test gap
**Status:** DONE
**Summary:** Write the missing suites for TICKET-016/017/018/021 per each ticket's
original "Done when". `profile.service.computeCompletion` is pure and must be tested
at 0% / partial / 100%. `markRead` and `deleteDocument`/`addReference` ownership
checks are Constitution Rule 1 boundaries — cover the forbidden path, not just happy path.
**Done when:** Four new suites pass; no production source modified.

---

### TICKET-025 — Google OAuth on the Express backend
**Status:** DONE
**Summary:** The web app authenticates ONLY via Google (`providers: [Google]`, single
"Continue with Google" button). Express supports only email+password. TICKET-023 as
originally written would have deleted the sole working login path. Adds
`GET /auth/google`, `GET /auth/google/callback`, `POST /auth/complete-registration`
(replacing the direct-Prisma `selectRole.ts` upsert), issuing the same httpOnly JWT
cookie. Requires `GOOGLE_*` env vars and nullable `passwordHash`.
**Done when:** OAuth round-trip issues a valid JWT; password login rejects null-hash accounts.

---

### TICKET-026 — Typed API client for the web app
**Status:** DONE
**Summary:** Replace the 2-function `lib/api.ts` stub with a typed io-ts client covering
every `/api/v1` endpoint. Must forward cookies explicitly via `next/headers` on the
server path — App Router `fetch` does NOT forward them cross-origin automatically —
and use `credentials: 'include'` in the browser. Maps HTTP status to typed errors and
never leaks raw backend error text (CLAUDE.md).
**Done when:** Full endpoint coverage, decode-failure and per-status tests pass.

---

### TICKET-027 — Migrate landlord pages off Prisma
**Status:** DONE-026)
**Summary:** `dashboard`, `properties`, `properties/new`, `applicants`,
`applications/[applicationId]` currently import `@rental-trust/database` directly.
Move to the API client. Preserve the three UI states (loading/empty/error) per CLAUDE.md.

---

### TICKET-028 — Migrate tenant + public pages off Prisma
**Status:** DONE-026)
**Summary:** `profile`, `applications`, `apply/[slug]`, `apply/[slug]/submit` and the
server actions `application/document/grant/property/reference/viewDocument`.
`viewDocument` must keep going through the backend so the `DOCUMENT_VIEWED` AuditEvent
is still written server-side (Constitution Rule 3).

---

### TICKET-029 — Remove NextAuth
**Status:** DONE025, 027, 028)
**Summary:** Delete `lib/auth.ts`, `auth.ts`, `types/next-auth.d.ts`,
`app/api/auth/[...nextauth]/`; reduce `middleware.ts` to a `token` cookie-presence
check; uninstall `next-auth`. 20 files currently reference it.

---

## Phase K — Design-File Alignment

Reference designs live in `design-files/` (vault, share, onboard, auth, landing,
landlord-flow, landlord-properties).

> **The designs depict more than MVP scope.** `vault.jsx` renders Stripe
> Identity, Plaid and Equifax verification, all out of scope (TICKET-031). Treat
> the files as visual reference — layout, spacing, component structure — and bind
> them to real MVP entities (Document, AccessGrant, Profile).

> **Token vocabulary differs from the app.** The designs are the source the Liquid Glass
> DS was derived from — `--glass-*`, `--liq-1..5`, `--shadow-*`, `--radius-*` match, but
> every semantic token was renamed. Copying JSX verbatim yields undefined vars and
> silently unstyled text. Translate:
> `--ink/-2/-3`→`--fg-1/-2/-3` · `--line/-2`→`--border-1/-2` ·
> `--sage/-deep/-soft`→`--color-sage/-dark/-light` · `--bg`→`--bg-1` ·
> `--page/-2`→`--surface-1/-2` · `--sans/serif/mono`→`--font-sans/serif/mono` ·
> `--danger/--warn`→`--color-danger/--color-warn`

### TICKET-030 — Document verification metadata
**Status:** DEFERRED — depends on TICKET-031
**Summary:** The designs render every tile with `verified`, `source` and a
verified-at timestamp; `Document` has none of these.
**Why deferred:** the only sources the designs name are the three providers that
are out of scope. With no verifier, `verified` is a column nothing can
legitimately set. Setting it by hand would make the platform assert a fact it
did not observe — Rule 5 (facts only, no interpretation) and Rule 9 (mandatory
source attribution) both rule that out. Revisit together with TICKET-031.

---

### TICKET-031 — Third-party verification providers
**Status:** OUT OF SCOPE — deferred by Fahad, 2026-08-03
**Summary:** Stripe Identity, Plaid income, Equifax credit summary as depicted in
`vault.jsx`.
**Decision:** briefly approved as a scope expansion on 2026-08-03, then reversed
the same day — these stay out for now. CLAUDE.md's "What Is NOT in MVP" list is
therefore correct as written and needs **no** change.
**If revived, the blockers are all external to the codebase:**
- No credentials. `utils/env.ts` validates 9 vars and fails fast; none are
  `STRIPE_*`/`PLAID_*`/`EQUIFAX_*`.
- Equifax requires a commercial data-furnisher agreement.
- Each provider needs an account, webhook endpoints and a sandbox before any
  code runs.

---

## Session log — 2026-08-03

Seven PRs merged (#30–#36). `main` moved from `9890083` to the frontend fully
running on the Express backend. Final: **331 tests** (230 backend + 101 web),
build/typecheck/lint clean.

### Completed
TICKET-024 (backend test gap) · 025 (Google OAuth) · 026 (typed API client) ·
027 (landlord pages) · 028 (tenant + public pages) · 029 (NextAuth removed) ·
034 (landlord document viewer restored).

TICKET-023 is superseded — as written it would have deleted the only working
login, since the web app was Google-OAuth-only while Express had email+password
only. Split into 025–029.

### Defects found and fixed en route
- **Constitution Rule 2 violation.** `POST /documents/upload-url` and
  `GET /profile` both returned the raw S3 `storageKey`. The document handler
  test had *asserted the leak was correct*; the profile handler had no coverage
  because its fixture used an empty documents array. Fixed at the HTTP boundary;
  both now assert the key appears nowhere in the serialised body.
- **Lint was failing at HEAD.** `eslint . --ext .ts` linted emitted `dist/`, and
  that noise masked 21 real errors in the E2E scaffold.
- **eslint results depended on cwd.** `parserOptions.project` resolves relative
  to CWD, so running from the repo root loaded the wrong tsconfig and produced
  ~20 phantom `no-unsafe-*` errors. Dangerous because the obvious fix is adding
  `any` casts to a file that was fine.
- **Build broke while every other check passed.** The API client reads cookies
  via `await import('next/headers')`; Next's static analysis cannot see through
  it, so it tried to statically prerender request-dependent pages. Unit tests,
  typecheck and lint were all green. `force-dynamic` on the root layout.
- **A dead Revoke button** shipped in ShareCard with no handler — Rule 4 says
  UI-only revocation is a bug, and GrantManager already did it properly.

---

## Still open

### TICKET-030 / TICKET-031 — Verification providers
**Status:** OUT OF SCOPE — deferred by Fahad, 2026-08-03
Stripe Identity / Plaid / Equifax stay out. CLAUDE.md's "What Is NOT in MVP"
list is correct as written and needs no change. TICKET-030 (the `verified` /
`source` columns) is deferred with them: with no verifier there is nothing that
could legitimately set those fields, and hand-setting them would violate
Rules 5 and 9.

**Consequence for the designs:** `design-files/vault.jsx` shows every document
tile as verified with a named provider. Build the vault UI from real MVP facts
instead — uploaded / not uploaded, and the grant's expiry — not from a
verification state the platform cannot observe.

### TICKET-033 — Share links have no backend
**Status:** DONE (PR #39)
Full share-link domain added: repository (createEvent only, no update/delete),
service owning the guard chain, handlers, routes. Raw tokens are never
persisted — only SHA-256 digests — and the token is returned exactly once at
creation. `/validate` is POST with the token in the body, not the path, because
`requestContext` logs `${method} ${path}` and a share token is a bearer
credential. The view IP is split into `ip` (observed) and `reportedClientIp`
(caller-claimed, unverified) so the trail never presents a claim as an
observation (Rule 9).

**apps/web now contains no runtime Prisma usage at all.** The residual
references to `@rental-trust/database` are `import type` (erased at compile).

### TICKET-035 — API shape gaps found during migration
**Status:** GAPS 1-3 DONE (PR #40) · GAP 4 DEFERRED — needs a product decision
Spec: `docs/superpowers/specs/2026-08-03-ten-035-api-shape-gaps.md`
- No landlord dashboard-summary endpoint; dashboard and applicants fan out
  `fetchPropertyApplications` per property (N+1).
- `PublicPropertyCodec` has no `status`, so the non-ACTIVE listing gate is
  enforced only server-side on submit.
- `GrantSummary` has no `applicationId`; the profile page joins grants to
  applications by `(propertyAddress, landlordName)` — safe only because
  duplicate applications 409, but a heuristic, not a key.
- `ApplicationCard` carries no tenant email, so the applicants table dropped it.


---

## TICKET-036 — Tenant email on ApplicationCard (was TEN-035 Gap 4)
**Status:** BLOCKED — needs a product decision, not engineering

The applicants table lost its tenant email column in the migration. Restoring it
means exposing tenant PII to landlords, which Rule 1 makes a deliberate call.
Three questions must be answered in writing first:

1. Does submitting an application constitute consent to share contact details
   with that specific landlord?
2. Should exposure be gated on an **active** `AccessGrant`, so revocation
   withdraws contact details too? An email that survives revocation is a copy,
   not shared access — precisely what Rule 2 exists to prevent.
3. Does surfacing it warrant an `AuditEvent`? Rule 3 says no access without an
   event, and `AuditEventType` currently has no suitable member.

That the old UI displayed it is **not** a justification — it read straight from
Prisma with no consent check at all.

---

## Phase K — Design-file alignment (opened 2026-08-03)

The UI was built before the design files landed and never matched them. The
Claude Design project `tenant-platform` was re-imported and verified identical
to the local `design-files/` copy (same file list, same content), so the local
files are the working reference.

### Decisions taken by Fahad, 2026-08-03

**Brand: Keyring.** The designs are branded Keyring throughout; the docs said
RentalTrust. The designs win. Docs, metadata and UI copy renamed.
`RentalTrust_ProductMaster.md` → `Keyring_ProductMaster.md`.

> **The `@rental-trust/*` npm package names are deliberately NOT renamed.**
> They appear in every cross-package import in the monorepo, and renaming them
> is a mechanical change with a large blast radius and no user-visible benefit.
> Worth doing as its own isolated ticket, not folded into UI work.

**PII moves to its own table** (TICKET-037). `email` / `name` / `phone` / `city`
come off `Tenant` and `Landlord` into a dedicated `PersonalInfo` table keyed by
`(subjectId, subjectType)`. One gated, auditable place for every piece of PII.
This is what unblocks TICKET-036.

**Onboarding is rebuilt as profile completion** (TICKET-042), not ID
verification. The design's five steps are choose-ID / capture / liveness selfie
/ verifying / verified — all TICKET-031 scope, still out. The visual shell is
kept; the steps become real MVP facts: details, documents, references, done.

### Tickets

| # | Scope | Status |
|---|-------|--------|
| TICKET-037 | PII isolation table | **DONE** (PR #44) |
| TICKET-038 | Design system foundation | **DONE** (PR #42) |
| TICKET-039 | App shell + layout | **DONE** (PR #43) |
| TICKET-040 | Landing page | **DONE** (PR #43) |
| TICKET-041 | Auth screens | **DONE** (PR #46) |
| TICKET-042 | Onboarding as profile completion | **DONE** (PR #46) |
| TICKET-043 | Tenant vault | **DONE** (PR #47) |
| TICKET-044 | Share sheet | **DONE** (PR #47) |
| TICKET-045 | Landlord property screens | **DONE** (PR #45) |
| TICKET-046 | Landlord view + public token view | **DONE** (PR #45) |
| TICKET-047 | Rebrand to Keyring | **DONE** (docs); package names deferred |

### TICKET-038 — Design system foundation (DONE, PR #42)

`globals.css` held 18 of the design system's ~180 classes, hand-copied. The
whole of `design-files/styles.css` is now ported (2039 lines → 166 top-level
classes) as a **mechanical translation**: the design's semantic token names
rewritten into the app's vocabulary, the design's values kept. Every custom
property reference in the result was verified to resolve to a token the app
defines — an undefined custom property fails silently, and that is how
invisible text ships.

Three defects surfaced during the port:

- **`.glass` was dead in the design file itself.** Its selector list read
  `.glass, %glass`; `%glass` is a Sass placeholder, and a single invalid
  selector voids the entire rule. The design system's most-used surface class
  did nothing at all.
- **The webfonts were a coin flip.** `:root` declared `--font-serif/-sans/-mono`
  as empty strings while `next/font` also defines them on `<html>`. Identical
  specificity, so the winner depended on stylesheet insertion order — and the
  losing case dropped the webfonts entirely. `:root` no longer declares them.
- **`<html>` carried `bg-[var(--bg-1)]`.** `--bg-1` is deliberately
  `transparent` so the liquid layer bleeds through non-glass surfaces; that
  class outranks `html { background: var(--surface-1) }` and would have painted
  the page base transparent.

Dark mode is declared twice on purpose — see the comment in `globals.css`. The
design only supports the explicit `[data-theme="dark"]` attribute, which the
inline script sets before paint, but that script is client-side and the
server-rendered first frame has no attribute at all.

`Badge` was retargeted onto the design's `.pill` family rather than adding a
competing `Pill` component. `.pill-danger` is an app extension: the design has
no danger variant because nothing in the designs is ever in a failed state, and
revoked access needs one.

### Standing constraint for every screen ticket

**The designs depict more than the product can observe.** Every vault tile,
every landlord fact panel and the whole landing hero advertise Stripe Identity,
Plaid and Equifax verification. There is no verification provider (TICKET-031,
out of scope) and `Document` has no `verified` / `source` / `verifiedAt` column
(TICKET-030, deferred precisely because nothing could legitimately set them).

Rule 5 (facts only, no interpretation) and Rule 9 (mandatory source
attribution) both forbid asserting a fact the platform did not observe. Screens
keep the designs' visual structure and bind it to facts that are real:
uploaded / not uploaded, `uploadedAt`, `completionPercent`, and a grant's
`expiresAt` / `revokedAt`.

### Phase K — outcome, 2026-08-03

Seven PRs merged (#42–#48). `main` moved from `d4b57f1` to the whole UI
rebuilt on the ported design system. Final: **546 tests** (273 backend +
254 web + 19 database), build/typecheck/lint clean. Web tests went 93 → 254.

Five agents ran in parallel worktrees behind hard scope fences. Every branch
was verified by merge-base, re-run locally, and grepped for the specific
guarantee its ticket was meant to uphold, rather than merged on its report.

#### Defects found while integrating

- **Tailwind was purging `views/` and `containers/`.** `tailwind.config.ts`
  listed only `app/` and `components/` in its `content` globs, so any utility
  class written in layers 2 and 3 of the architecture — the two layers
  `docs/FRONTEND_ENGINEERING.md` mandates — was stripped from the production
  stylesheet while working perfectly in dev. No build, lint, typecheck or unit
  test can catch this; the classes are present in the source and every test
  environment renders fine. It surfaces only as unstyled markup in production.
- **A confidently wrong diagnosis in a commit body.** One agent asserted that
  `<form action={fn}>` and `useFormState`/`useFormStatus` are unsupported here
  and that `SubmitForm`, `ProfileForm`, `GrantManager` and `SignOutButton` are
  "silently broken at runtime". They are not. Next 14 aliases `react-dom` to
  its bundled React canary (`next/dist/compiled/react-dom`) for App Router
  client components, and that build exports both hooks. Only Jest resolves the
  public `react-dom` 18.3.1, which is the entire source of the
  `Invalid value for prop 'action'` warning in test output. The message was
  amended before merge — left standing it was an invitation to delete four
  files of working code.
- **The tenant layout had no sidebar at all.** TICKET-039 built `AppShell` but
  could not wire it, since both route-group layouts belonged to concurrent
  tickets. Signed-in tenants had no navigation until PR #48.
- **A wrong fact in one of my own specs.** I told the landlord agent that
  `PublicPropertyCodec` carries `status`. It does not — TEN-035 Gap 2 was
  resolved by `findBySlug` returning `null` for non-ACTIVE listings so the
  service 404s them. The agent checked instead of fabricating the field.

#### Still open

- **TICKET-036** — tenant email on `ApplicationCard`. Still blocked on the
  three product questions; the PII table (TICKET-037) removes the storage
  obstacle but not the consent decision.
- **TICKET-030 / TICKET-031** — verification providers. Unchanged, out of scope.
- **`DocumentStatusBadge`** still exposes `VERIFIED` / `DISPUTED` variants that
  nothing in the schema can legitimately produce. Nothing imports them for
  documents any more. Remove or repoint.
- **Jest does not map `react-dom` to Next's canary**, so components built on
  `useFormState`/`useFormStatus` cannot be covered by a component test at all.
- **`@rental-trust/*` package names** still carry the old brand.
- **The PII migration has never run against a real Postgres.** Docker was
  unavailable in the session that wrote it. Run it against staging before
  production; it has a pre-flight guard for cross-role email collisions but the
  guard itself is also unexercised.
