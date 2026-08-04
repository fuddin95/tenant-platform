# TEN-035 — API shape gaps surfaced by the frontend migration

> **Status:** spec, ready to implement
> **Author:** Fahad (via Claude) · 2026-08-03
> **Context:** PR #35 moved the web app off Prisma onto the Express backend. Four
> gaps in the API forced the frontend into workarounds. Each is recorded below
> with the workaround it caused, so the fix can be judged against real damage
> rather than taste.

---

## Background

Until PR #35 the web app queried Prisma directly, so any shape the UI wanted was
available for free. Moving to HTTP made the API's actual surface the binding
constraint, and four places came up short. None of these are blocking — the app
works — but each one either costs requests, weakens a guarantee, or relies on a
heuristic that will eventually be wrong.

**Read before implementing:** `/CLAUDE.md` (the Constitution is binding),
`apps/backend/src/container.ts`, and `apps/web/src/lib/api.ts`.

---

## Gap 1 — No landlord dashboard summary (N+1 fan-out)

**Where:** `apps/web/src/app/(landlord)/dashboard/page.tsx`,
`apps/web/src/app/(landlord)/applicants/page.tsx`

**Now:**
```ts
const perProperty = await Promise.all(
  properties.map((property) => fetchPropertyApplications(property.id)),
)
```
One request per property, every render, on two pages. A landlord with 30
properties issues 31 requests to draw one dashboard.

**Wanted:** an endpoint returning a landlord's applications across all their
properties in one call.

Suggested: `GET /api/v1/applications` (LANDLORD auth) → `ApplicationCard[]`, each
carrying `propertyId` and `propertyAddress` so the client does not have to
re-join. The tenant equivalent (`GET /applications/mine`) already exists; this is
its landlord counterpart.

Implement by adding `findByLandlord(landlordId)` to `IApplicationRepository` — a
single Prisma query filtering `property.landlordId`. Do **not** implement it as a
loop over properties in the service; that just moves the N+1 server-side.

**Constitution:** ownership filtering is Rule 1. The query must filter by
`landlordId` in the database, never fetch-then-filter in JS.

---

## Gap 2 — `PublicProperty` has no `status`

**Where:** `apps/backend/src/repositories/interfaces/IPropertyRepository.ts`

`PublicProperty` exposes `id, landlordId, address, city, rent, bedrooms,
landlordName, requiredDocs` — no `status`.

**Damage:** before the migration, `/apply/[slug]` hid the "Apply" button for
properties that were not `ACTIVE`. That gate is gone. A FILLED or INACTIVE
listing now renders a working Apply button; the only thing stopping submission is
server-side validation at submit time. The user sees an apparently live listing
and gets an error only after committing.

**Wanted:** either
- (a) add `status` to `PublicProperty` and restore the client-side gate, or
- (b) have `findBySlug` return `null` for non-ACTIVE properties, so the page 404s.

**(b) is preferred** — a non-ACTIVE listing arguably should not be publicly
reachable at all, and it cannot be forgotten by a future caller. If you choose
(b), confirm the 404 path is what we want for a FILLED property whose link a
tenant already has, and say so in the PR. If you choose (a), the client gate is
UI-only and the server check must stay.

Note `getBySlug` in `property.handlers.ts` already strips `id` and `landlordId`
at the HTTP layer (Rule 1). Keep that.

---

## Gap 3 — `GrantSummary` has no `applicationId`

**Where:** `apps/backend/src/repositories/interfaces/IGrantRepository.ts`

`GrantSummary` carries `id, landlordName, propertyAddress, grantedAt, expiresAt,
allowedDocs, status` — no `applicationId`.

**Damage:** `apps/web/src/app/(tenant)/profile/page.tsx` joins grants to
applications by matching `(propertyAddress, landlordName)`. That is only unique
because the backend 409s on duplicate applications per `(tenantId, propertyId)`.
It is a heuristic standing in for a foreign key, and it breaks the moment one
landlord lists two units at the same address — which is normal for an apartment
building.

**Wanted:** add `applicationId` to `GrantSummary` and replace the string-match
join in the profile page with a real key.

**Constitution:** this is tenant-facing data about the tenant's own grants
(Rule 6, full tenant visibility). Adding it exposes nothing new.

---

## Gap 4 — `ApplicationCard` has no tenant email ⚠️ needs a decision

**Where:** `apps/backend/src/repositories/interfaces/IApplicationRepository.ts`

`ApplicationCard` carries `id, tenantName, submittedAt, status,
profileCompletion, missingDocs` — no email.

**Damage:** the applicants table dropped its tenant email column in the
migration. A landlord can see who applied but has no way to contact them.

**This one is not a mechanical fix.** Tenant email is PII, and Rule 1 says
tenants own their data. Before implementing, answer:

1. Does submitting an application constitute consent to share contact details
   with that specific landlord? (Plausibly yes — the tenant initiated it — but it
   should be a decision, not an accident of shape.)
2. If yes, should exposure be gated on an **active** `AccessGrant`, so revocation
   withdraws contact details too (Rule 4)? An email that survives revocation is a
   copy, not shared access — which is exactly what Rule 2 exists to prevent.
3. Does surfacing it warrant an `AuditEvent`? Rule 3 says no access without an
   event. Note `AuditEventType` has no suitable member today.

**Do not implement Gap 4 without a written answer to these.** Raise it in the PR
and implement Gaps 1–3 first if the answer is not settled. Shipping the email
because the old UI happened to show it is not a justification — the old UI read
it straight from Prisma with no consent check at all.

---

## Out of scope

- Stripe / Plaid / Equifax verification (TICKET-031, deferred).
- `verified` / `source` columns on `Document` (TICKET-030, deferred with it).
- Share-link endpoints (TICKET-033, separate work in flight).

---

## Definition of done

- Gaps 1–3 implemented; Gap 4 either implemented with a written rationale or
  explicitly deferred in the PR body.
- Unit tests for every new repository method and service path, covering the
  **forbidden** cases (wrong landlord, wrong tenant), not just happy paths.
- Client functions and io-ts codecs updated in `apps/web/src/lib/api.ts` and
  `apps/web/src/types/codecs.ts`; consuming pages updated to drop their
  workarounds — the N+1 fan-out and the `(propertyAddress, landlordName)` join
  should both be gone.
- `npm run typecheck`, `npm run lint`, `npm test`, **and `npm run build`** all
  pass. The build is not optional: it catches Next.js prerender failures that
  unit tests cannot.
