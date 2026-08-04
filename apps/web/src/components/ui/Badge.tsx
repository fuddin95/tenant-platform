import React from 'react';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  readonly variant: BadgeVariant;
  readonly children: React.ReactNode;
}

/**
 * Badge renders the design system's `.pill` family (globals.css) rather than
 * ad-hoc Tailwind colours, so status chips pick up the glass treatment,
 * backdrop blur and inset highlight that every other surface has. `.pill`
 * alone is the neutral variant; the modifiers tint it.
 */
const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'pill pill-sage',
  warning: 'pill pill-cream',
  danger: 'pill pill-danger',
  neutral: 'pill',
};

export function Badge({ variant, children }: BadgeProps) {
  return <span className={VARIANT_CLASSES[variant]}>{children}</span>;
}

// ---------------------------------------------------------------------------
// AccessGrant status badges
// ---------------------------------------------------------------------------

type AccessGrantStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';

const ACCESS_GRANT_VARIANT: Record<AccessGrantStatus, BadgeVariant> = {
  ACTIVE: 'success',
  EXPIRED: 'warning',
  REVOKED: 'danger',
};

const ACCESS_GRANT_LABEL: Record<AccessGrantStatus, string> = {
  ACTIVE: 'Active',
  EXPIRED: 'Expired',
  REVOKED: 'Revoked',
};

interface AccessGrantBadgeProps {
  readonly status: AccessGrantStatus;
}

export function AccessGrantBadge({ status }: AccessGrantBadgeProps) {
  return (
    <Badge variant={ACCESS_GRANT_VARIANT[status]}>
      {ACCESS_GRANT_LABEL[status]}
    </Badge>
  );
}

// ---------------------------------------------------------------------------
// Application status badges
// ---------------------------------------------------------------------------

type ApplicationStatus =
  | 'PENDING'
  | 'REVIEWING'
  | 'SHORTLISTED'
  | 'DECLINED'
  | 'ACCEPTED';

const APPLICATION_VARIANT: Record<ApplicationStatus, BadgeVariant> = {
  PENDING: 'warning',
  REVIEWING: 'success',
  SHORTLISTED: 'success',
  DECLINED: 'danger',
  ACCEPTED: 'success',
};

const APPLICATION_LABEL: Record<ApplicationStatus, string> = {
  PENDING: 'Pending',
  REVIEWING: 'Reviewing',
  SHORTLISTED: 'Shortlisted',
  DECLINED: 'Declined',
  ACCEPTED: 'Accepted',
};

interface ApplicationStatusBadgeProps {
  readonly status: ApplicationStatus;
}

export function ApplicationStatusBadge({ status }: ApplicationStatusBadgeProps) {
  return (
    <Badge variant={APPLICATION_VARIANT[status]}>
      {APPLICATION_LABEL[status]}
    </Badge>
  );
}

// ---------------------------------------------------------------------------
// Document status badges — deliberately absent
// ---------------------------------------------------------------------------
//
// There was a `DocumentStatusBadge` here with VERIFIED / PENDING / DISPUTED
// variants. It is removed rather than left unused, because `Document` has no
// column that could legitimately produce any of those states: there is no
// verification provider (TICKET-031, out of scope) and no `verified` / `source`
// / `verifiedAt` field (TICKET-030, deferred for exactly that reason).
//
// A ready-made "Verified" badge sitting in the design-system folder is an
// invitation to render a fact the platform never observed, which Rule 5 (facts
// only, no interpretation) and Rule 9 (mandatory source attribution) both
// forbid. Documents are uploaded or not uploaded; that is the whole vocabulary
// until a real verifier exists.
//
// DISPUTED is a separate matter. Rule 7 makes disputes a real concept, but one
// that belongs to recorded facts rather than to documents, and nothing models
// it yet. Reintroduce it with the schema that backs it, not before.
