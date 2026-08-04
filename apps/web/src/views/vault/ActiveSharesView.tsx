import React from 'react';
import { ShareCard } from '@/components/tenant/ShareCard';
import { Icon } from '@/components/ui/Icon';
import { ShareModalContainer } from '@/containers/sharing/ShareModalContainer';
import { RevokeShareLinkContainer } from '@/containers/sharing/RevokeShareLinkContainer';
import { FACT_LABELS } from '@/views/sharing/constants';
import type { ShareLinkSummary } from '@/types/codecs';
import { computeExpiryMeter } from './shareFormat';

export type ActiveSharesViewProps = {
  readonly shareLinks: readonly ShareLinkSummary[];
};

/**
 * ActiveSharesView — the vault's "Active sharing" section: every ShareLink
 * the tenant has created, with a real, working revoke control on each
 * active one (Constitution Rule 4 — every revoke control here reaches
 * containers/sharing/RevokeShareLinkContainer.tsx, which posts to the
 * backend-enforced revokeShareLinkAction; there is no other revoke UI in
 * this view).
 */
export function ActiveSharesView({ shareLinks }: ActiveSharesViewProps) {
  const active = shareLinks.filter((s) => s.status === 'ACTIVE');
  const history = shareLinks.filter((s) => s.status !== 'ACTIVE');

  const newShareTrigger = (
    <button type="button" className="btn btn-soft">
      <Icon name="Plus" size="sm" /> New share
    </button>
  );

  return (
    <div className="vault-section">
      <div className="vault-section-head">
        <div>
          <h2>Active sharing</h2>
          <div className="meta">Time-bound view links. Revoke any time — access ends immediately.</div>
        </div>
        <ShareModalContainer trigger={newShareTrigger} />
      </div>

      {shareLinks.length === 0 ? (
        <div className="access-grid">
          <ShareModalContainer
            trigger={
              <button type="button" className="access-card empty" style={{ width: '100%' }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 999,
                    background: 'var(--bg-2)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 6px',
                    color: 'var(--fg-2)',
                  }}
                >
                  <Icon name="Plus" size="md" />
                </div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>Share with a landlord</div>
                <div style={{ fontSize: 12.5, color: 'var(--fg-3)', maxWidth: 240, marginTop: 4 }}>
                  Send a time-bound view link. Choose what they see.
                </div>
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="access-grid">
            {active.map((share) => {
              const meter = computeExpiryMeter(share.createdAt, share.expiresAt);
              return (
                <ShareCard
                  key={share.id}
                  name={share.recipientName}
                  sub={`${share.relation} · ${share.recipientEmail}`}
                  sharedItems={share.allowedFacts.map((f) => FACT_LABELS[f])}
                  status="ACTIVE"
                  expiresPct={meter.pct}
                  expiresLabel={meter.label}
                  revokeSlot={<RevokeShareLinkContainer shareLinkId={share.id} />}
                />
              );
            })}
          </div>

          {history.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <p
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--fg-3)',
                  marginBottom: 10,
                }}
              >
                History
              </p>
              <div className="access-grid">
                {history.map((share) => (
                  <ShareCard
                    key={share.id}
                    name={share.recipientName}
                    sub={`${share.relation} · ${share.recipientEmail}`}
                    sharedItems={share.allowedFacts.map((f) => FACT_LABELS[f])}
                    status={share.status}
                    expiresPct={0}
                    expiresLabel={share.status}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
