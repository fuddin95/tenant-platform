import React from 'react';
import { Icon } from '@/components/ui/Icon';

export type ShareStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';

export type ShareCardProps = {
  readonly name: string;
  readonly sub: string;
  readonly sharedItems: readonly string[];
  /** Real, backend-computed grant/share status — never inferred client-side. */
  readonly status: ShareStatus;
  readonly expiresPct: number; // 0-1, where 1 = full time remaining
  readonly expiresLabel: string;
  /**
   * Constitution Rule 4 (revocation is immediate and absolute; "UI-only
   * revocation is a bug"): ShareCard itself stays a pure component and never
   * wires a revoke control to anything — a `<button>` here with no handler
   * has shipped before and had to be removed. Callers that need a working
   * revoke control pass one in, already wired to the real server action
   * (see containers/sharing/RevokeShareLinkContainer.tsx). Omitting this
   * prop renders no control at all, which is correct for non-active shares.
   */
  readonly revokeSlot?: React.ReactNode;
};

const STATUS_PILL_CLASS: Record<ShareStatus, string> = {
  ACTIVE: 'pill pill-sage pill-dot',
  EXPIRED: 'pill',
  REVOKED: 'pill pill-danger',
};

const STATUS_LABEL: Record<ShareStatus, string> = {
  ACTIVE: 'Live',
  EXPIRED: 'Expired',
  REVOKED: 'Revoked',
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

/**
 * Design shows a recipient photo (hotlinked from Unsplash in the design
 * file) — nothing in ShareLinkSummary/GrantSummary carries a photo, and this
 * app never hotlinks external images anyway. This renders the same `.access-
 * card-avatar` sizing/shadow with a token-built gradient and the recipient's
 * initials instead, so the layout matches without inventing an image.
 */
function RecipientAvatar({ name }: { readonly name: string }) {
  return (
    <span
      className="access-card-avatar"
      aria-hidden="true"
      style={{
        background: 'linear-gradient(135deg, var(--liq-1) 0%, var(--liq-2) 100%)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        fontWeight: 600,
        color: 'var(--fg-1)',
      }}
    >
      {initials(name)}
    </span>
  );
}

/**
 * ShareCard — a presentational card showing a single share (AccessGrant or
 * ShareLink) from the tenant's point of view. Displays recipient, the fact
 * categories shared, real status, and — for an active share — how much of
 * the time window remains.
 */
export function ShareCard({
  name,
  sub,
  sharedItems,
  status,
  expiresPct,
  expiresLabel,
  revokeSlot,
}: ShareCardProps) {
  return (
    <div className="access-card">
      {/* Header with name, sub, and status badge */}
      <div className="access-card-head">
        <RecipientAvatar name={name} />
        <div style={{ flex: 1 }}>
          <div className="access-card-name">{name}</div>
          <div className="access-card-sub">{sub}</div>
        </div>

        <span className={STATUS_PILL_CLASS[status]} style={{ padding: '4px 10px', fontSize: 11.5 }}>
          {STATUS_LABEL[status]}
        </span>
      </div>

      {/* Shared items section */}
      <div>
        <div
          style={{
            fontSize: 12,
            color: 'var(--fg-3)',
            marginBottom: 8,
            letterSpacing: '0.04em',
          }}
        >
          SHARED
        </div>
        <div className="access-shared">
          {sharedItems.map((item) => (
            <span key={item} className="pill">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Expiry meter and label */}
      {status === 'ACTIVE' && (
        <div>
          <div className="access-meter">
            <span className="access-meter-bar" style={{ right: `${(1 - expiresPct) * 100}%` }} />
          </div>
          <div className="access-card-foot" style={{ marginTop: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Icon name="Clock" size="xs" /> {expiresLabel}
            </span>
            {revokeSlot}
          </div>
        </div>
      )}
    </div>
  );
}
