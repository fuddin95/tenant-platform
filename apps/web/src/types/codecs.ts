export * from '@rental-trust/types';
import * as t from 'io-ts';
import {
  PropertyStatusCodec,
  ApplicationStatusCodec,
  DocumentTypeCodec,
} from '@rental-trust/types';

// FE-only codecs
export const TenantProfileCodec = t.type({
  id: t.string,
  tenantId: t.string,
  completionPercent: t.number,
  documents: t.array(
    t.type({
      id: t.string,
      type: t.union([
        t.literal('GOVERNMENT_ID'), t.literal('PROOF_OF_INCOME'),
        t.literal('PAY_STUB'), t.literal('EMPLOYMENT_LETTER'),
        t.literal('REFERENCE_CONTACT'), t.literal('CREDIT_REPORT'),
      ]),
      uploadedAt: t.string,
    })
  ),
});
export type TenantProfile = t.TypeOf<typeof TenantProfileCodec>;

export const ApiErrorCodec = t.type({ error: t.string });
export type ApiError = t.TypeOf<typeof ApiErrorCodec>;

// ─────────────────────────────────────────────────────────────────────────
// Backend API response codecs
//
// Everything below is derived by reading the actual handlers/services in
// apps/backend/src/handlers and apps/backend/src/services — not guessed —
// and is consumed by the typed client in apps/web/src/lib/api.ts.
//
// A few names deliberately do NOT reuse similarly-named codecs re-exported
// above from @rental-trust/types (PropertyCardCodec, ApplicationSummaryCodec,
// AccessGrantCodec): those were hand-written earlier and, on inspection,
// don't match what the backend actually sends on the wire (see notes below
// each one). Rather than change codecs another test file depends on, new
// precise codecs are added here under different names, and api.ts uses
// those.
// ─────────────────────────────────────────────────────────────────────────

export const RoleCodec = t.union([t.literal('LANDLORD'), t.literal('TENANT')]);
export type Role = t.TypeOf<typeof RoleCodec>;

// Derived locally — @rental-trust/types exports PropertyStatusCodec but no
// corresponding `PropertyStatus` type alias.
export type PropertyStatus = t.TypeOf<typeof PropertyStatusCodec>;

// POST /auth/register, POST /auth/login, GET /auth/me
// (apps/backend/src/services/auth.service.ts SafeUser — passwordHash is
// stripped server-side before this is ever built)
export const SafeUserCodec = t.type({
  id: t.string,
  email: t.string,
  name: t.string,
  role: RoleCodec,
});
export type SafeUser = t.TypeOf<typeof SafeUserCodec>;

// ── Properties ─────────────────────────────────────────────────────────
//
// GOTCHA: Property.rent is a Prisma `Decimal(10,2)`. Prisma's Decimal has a
// custom toJSON() that returns a STRING, so res.json() on a raw Property row
// sends `rent` over the wire as e.g. "1500.00" — a JSON string, not a
// number — for every landlord CRUD endpoint (list/create/getById/update).
// The one exception is GET /properties/apply/:slug, whose repository method
// (IPropertyRepository.findBySlug) explicitly does `rent: Number(row.rent)`
// before responding, so THAT endpoint sends a real JSON number. This codec
// accepts either wire shape and always decodes to `number`, so callers
// never have to special-case the inconsistency.
export const DecimalStringCodec = new t.Type<number, string, unknown>(
  'DecimalString',
  (u): u is number => typeof u === 'number',
  (u, c) => {
    if (typeof u === 'number') return t.success(u);
    if (typeof u === 'string' && u.trim() !== '' && !Number.isNaN(Number(u))) {
      return t.success(Number(u));
    }
    return t.failure(u, c);
  },
  String,
);

// Full Property row — GET /properties, GET /properties/:id,
// POST /properties, PATCH /properties/:id
const PropertyBaseCodec = t.type({
  id: t.string,
  landlordId: t.string,
  address: t.string,
  unitNumber: t.union([t.string, t.null]),
  city: t.string,
  rent: DecimalStringCodec,
  bedrooms: t.number,
  applySlug: t.string,
  status: PropertyStatusCodec,
  requiredDocs: t.array(DocumentTypeCodec),
  createdAt: t.string,
  updatedAt: t.string,
});
export const PropertyCodec = PropertyBaseCodec;
export type Property = t.TypeOf<typeof PropertyCodec>;

// GET /properties returns PropertyWithCount (Property + applicationCount)
export const PropertyWithCountCodec = t.intersection([
  PropertyBaseCodec,
  t.type({ applicationCount: t.number }),
]);
export type PropertyWithCount = t.TypeOf<typeof PropertyWithCountCodec>;

// GET /properties/apply/:slug (PUBLIC, unauthenticated).
// property.handlers.ts `getBySlug` explicitly destructures off `id` and
// `landlordId` before responding — `{ id: _id, landlordId: _lid, ...publicView }`
// — so those two fields are NOT part of the wire shape even though the
// backend's internal `PublicProperty` type declares them.
export const PublicPropertyCodec = t.type({
  address: t.string,
  city: t.string,
  rent: t.number,
  bedrooms: t.number,
  landlordName: t.string,
  requiredDocs: t.array(DocumentTypeCodec),
});
export type PublicProperty = t.TypeOf<typeof PublicPropertyCodec>;

// GET /properties/:id/applications — landlord's application cards for one
// property (apps/backend/src/repositories/interfaces/IApplicationRepository.ts
// ApplicationCard)
export const ApplicationCardCodec = t.type({
  id: t.string,
  tenantName: t.string,
  submittedAt: t.string,
  status: ApplicationStatusCodec,
  profileCompletion: t.number,
  missingDocs: t.array(DocumentTypeCodec),
});
export type ApplicationCard = t.TypeOf<typeof ApplicationCardCodec>;

// GET /applications (LANDLORD auth) — every application across all of this
// landlord's properties in one call (IApplicationRepository.LandlordApplicationCard,
// TEN-035 Gap 1). Same shape as ApplicationCard plus the property context, so
// the dashboard and applicants pages don't have to re-join against
// fetchProperties or fan out one request per property.
export const LandlordApplicationCardCodec = t.intersection([
  ApplicationCardCodec,
  t.type({
    propertyId: t.string,
    propertyAddress: t.string,
    propertyCity: t.string,
  }),
]);
export type LandlordApplicationCard = t.TypeOf<typeof LandlordApplicationCardCodec>;

// ── Applications ───────────────────────────────────────────────────────

// GET /applications/mine — tenant's own application summaries
// (IApplicationRepository.ApplicationSummary). Named distinctly from the
// pre-existing `ApplicationSummaryCodec` re-exported above from
// @rental-trust/types, whose shape (id/status/submittedAt/propertyId)
// does not match what this endpoint actually returns.
export const TenantApplicationSummaryCodec = t.type({
  id: t.string,
  propertyAddress: t.string,
  landlordName: t.string,
  submittedAt: t.string,
  grantStatus: t.union([t.literal('ACTIVE'), t.literal('EXPIRED'), t.literal('REVOKED')]),
});
export type TenantApplicationSummary = t.TypeOf<typeof TenantApplicationSummaryCodec>;

// POST /applications (ApplicationService.SubmitResult)
export const SubmitApplicationResultCodec = t.type({
  applicationId: t.string,
  grantId: t.string,
});
export type SubmitApplicationResult = t.TypeOf<typeof SubmitApplicationResultCodec>;

// GET /applications/:id and PATCH /applications/:id/status.
// application.service.ts `getById` returns the raw Application row for a
// LANDLORD caller, and the same row with `status` stripped for a TENANT
// caller (schema.prisma comments this as "NOT shown to tenant" —
// Constitution Rule 6). `status` is therefore optional here to cover both
// call sites with one codec; `updateStatus` (LANDLORD-only) always includes it.
const ApplicationDetailBaseCodec = t.type({
  id: t.string,
  tenantId: t.string,
  propertyId: t.string,
  submittedAt: t.string,
  updatedAt: t.string,
});
// The active consent record governing document access. Null once the tenant
// revokes. Without this the landlord has no grantId and cannot open any
// document, since the viewer needs one to write DOCUMENT_VIEWED (Rule 3).
export const ApplicationGrantCodec = t.type({
  id: t.string,
  expiresAt: t.string,
  allowedDocs: t.array(DocumentTypeCodec),
});
export type ApplicationGrant = t.TypeOf<typeof ApplicationGrantCodec>;

export const ApplicationDetailCodec = t.intersection([
  ApplicationDetailBaseCodec,
  t.type({ grant: t.union([ApplicationGrantCodec, t.null]) }),
  t.partial({ status: ApplicationStatusCodec }),
]);
export type ApplicationDetail = t.TypeOf<typeof ApplicationDetailCodec>;

// ── Grants ─────────────────────────────────────────────────────────────

// GET /grants — tenant's grant list (IGrantRepository.GrantSummary).
// `applicationId` (TEN-035 Gap 3) is the real foreign key back to the owning
// application — apps/web/src/app/(tenant)/profile/page.tsx joins on it
// directly instead of matching (propertyAddress, landlordName).
export const GrantSummaryCodec = t.type({
  id: t.string,
  applicationId: t.string,
  landlordName: t.string,
  propertyAddress: t.string,
  grantedAt: t.string,
  expiresAt: t.string,
  allowedDocs: t.array(DocumentTypeCodec),
  status: t.union([t.literal('ACTIVE'), t.literal('EXPIRED'), t.literal('REVOKED')]),
});
export type GrantSummary = t.TypeOf<typeof GrantSummaryCodec>;

// POST /applications/:applicationId/grants — raw AccessGrant row
// (grant.service.ts `create` returns grantRepo.create(...) unmodified).
// Deliberately NOT reusing the pre-existing `AccessGrantCodec` re-exported
// above from @rental-trust/types: that codec omits `applicationId` and
// `revokedBy`, both of which are present on the real Prisma row this
// endpoint returns.
export const CreatedGrantCodec = t.type({
  id: t.string,
  applicationId: t.string,
  grantedAt: t.string,
  expiresAt: t.string,
  revokedAt: t.union([t.string, t.null]),
  revokedBy: t.union([t.string, t.null]),
  allowedDocs: t.array(DocumentTypeCodec),
});
export type CreatedGrant = t.TypeOf<typeof CreatedGrantCodec>;

// ── Documents ──────────────────────────────────────────────────────────
//
// SECURITY (Constitution Rule 2 — "raw S3 keys never reach the client"):
// POST /documents/upload-url previously returned the raw storageKey on the
// wire; that leak was fixed backend-side in document.handlers.ts, which now
// strips it at the HTTP boundary. `t.exact` is retained as defence in depth
// so storageKey is dropped on decode even if the server ever regresses.
export const DocumentUploadUrlCodec = t.exact(
  t.type({
    uploadUrl: t.string,
    documentId: t.string,
  }),
);
export type DocumentUploadUrl = t.TypeOf<typeof DocumentUploadUrlCodec>;

// GET /documents/:documentId/url (DocumentService.GetViewUrlResult)
export const DocumentViewUrlCodec = t.type({
  url: t.string,
  expiresAt: t.string,
});
export type DocumentViewUrl = t.TypeOf<typeof DocumentViewUrlCodec>;

// ── Profile ────────────────────────────────────────────────────────────
//
// SECURITY (Constitution Rule 2): GET /profile returns Document rows pulled
// by a Prisma `include`, which formerly carried the raw storageKey for every
// document. Fixed backend-side in profile.handlers.ts, which strips the key
// at the HTTP boundary. This codec omits storageKey from its shape and uses
// `t.exact` as defence in depth, so it is dropped on decode regardless.
export const ProfileDocumentCodec = t.exact(
  t.type({
    id: t.string,
    profileId: t.string,
    type: DocumentTypeCodec,
    fileName: t.string,
    mimeType: t.string,
    sizeBytes: t.number,
    replacedAt: t.union([t.string, t.null]),
    uploadedAt: t.string,
  }),
);
export type ProfileDocument = t.TypeOf<typeof ProfileDocumentCodec>;

export const TenantReferenceCodec = t.type({
  id: t.string,
  profileId: t.string,
  name: t.string,
  relationship: t.string,
  phone: t.union([t.string, t.null]),
  email: t.union([t.string, t.null]),
  createdAt: t.string,
});
export type TenantReference = t.TypeOf<typeof TenantReferenceCodec>;

// GET /profile — full profile with documents + references
// (IProfileRepository.ProfileWithDocs).
//
// NOTE: this is intentionally a NEW codec, not a rewrite of the
// pre-existing `TenantProfileCodec` above. That codec's shape is locked in
// by an existing test (apps/web/src/types/__tests__/codecs.test.ts) that is
// outside this task's file-ownership boundary, and it does not match the
// real backend response anyway (it's missing references, createdAt,
// updatedAt, and several document fields). `ProfileCodec` here is the
// accurate one, and it's what apps/web/src/lib/api.ts actually decodes
// against.
export const ProfileCodec = t.type({
  id: t.string,
  tenantId: t.string,
  completionPercent: t.number,
  createdAt: t.string,
  updatedAt: t.string,
  documents: t.array(ProfileDocumentCodec),
  references: t.array(TenantReferenceCodec),
});
export type Profile = t.TypeOf<typeof ProfileCodec>;

// ── Notifications ──────────────────────────────────────────────────────

export const ActorTypeCodec = t.union([
  t.literal('TENANT'),
  t.literal('LANDLORD'),
  t.literal('SYSTEM'),
]);
export type ActorType = t.TypeOf<typeof ActorTypeCodec>;

export const NotificationTypeCodec = t.union([
  t.literal('MISSING_DOCUMENTS'),
  t.literal('LANDLORD_VIEWED_PROFILE'),
  t.literal('ACCESS_EXPIRING_SOON'),
  t.literal('APPLICATION_RECEIVED'),
]);
export type NotificationType = t.TypeOf<typeof NotificationTypeCodec>;

// GET /notifications, PATCH /notifications/:id/read
export const NotificationCodec = t.type({
  id: t.string,
  applicationId: t.string,
  recipientId: t.string,
  recipientType: ActorTypeCodec,
  type: NotificationTypeCodec,
  read: t.boolean,
  createdAt: t.string,
});
export type Notification = t.TypeOf<typeof NotificationCodec>;

// GET /documents?grantId= — metadata for the documents a grant actually shares.
// storageKey is absent by construction: the backend strips it and t.exact drops
// it on decode, so a server regression still cannot leak an S3 key (Rule 2).
export const GrantedDocumentCodec = t.exact(
  t.type({
    id: t.string,
    type: DocumentTypeCodec,
    fileName: t.string,
    mimeType: t.string,
    sizeBytes: t.number,
    uploadedAt: t.string,
  }),
);
export type GrantedDocument = t.TypeOf<typeof GrantedDocumentCodec>;

// ── Share links (TICKET-033) ───────────────────────────────────────────
//
// tokenHash is absent by construction — it is a credential digest and the
// backend never puts it on the wire. t.exact drops it on decode regardless.
export const FactCategoryCodec = t.union([
  t.literal('IDENTITY'),
  t.literal('INCOME'),
  t.literal('RENTAL_HISTORY'),
  t.literal('REFERENCES'),
  t.literal('CREDIT'),
]);
export type FactCategory = t.TypeOf<typeof FactCategoryCodec>;

export const ShareLinkSummaryCodec = t.exact(
  t.type({
    id: t.string,
    recipientEmail: t.string,
    recipientName: t.string,
    relation: t.string,
    allowedFacts: t.array(FactCategoryCodec),
    expiresAt: t.string,
    viewedAt: t.union([t.string, t.null]),
    revokedAt: t.union([t.string, t.null]),
    createdAt: t.string,
    status: t.union([t.literal('ACTIVE'), t.literal('REVOKED'), t.literal('EXPIRED')]),
  }),
);
export type ShareLinkSummary = t.TypeOf<typeof ShareLinkSummaryCodec>;

// The raw token is returned exactly once, at creation. It is never stored and
// cannot be recovered — only its SHA-256 digest is persisted (Rule 2).
export const CreateShareLinkResultCodec = t.type({
  id: t.string,
  token: t.string,
});
export type CreateShareLinkResult = t.TypeOf<typeof CreateShareLinkResultCodec>;

export const ShareLinkViewCodec = t.type({
  id: t.string,
  recipientName: t.string,
  recipientEmail: t.string,
  allowedFacts: t.array(FactCategoryCodec),
  expiresAt: t.string,
  viewedAt: t.union([t.string, t.null]),
});

export const ValidateTokenResultCodec = t.union([
  t.type({ status: t.literal('valid'), shareLink: ShareLinkViewCodec }),
  t.type({ status: t.literal('not_found') }),
  t.type({ status: t.literal('revoked') }),
  t.type({ status: t.literal('expired') }),
]);
export type ValidateTokenResult = t.TypeOf<typeof ValidateTokenResultCodec>;
