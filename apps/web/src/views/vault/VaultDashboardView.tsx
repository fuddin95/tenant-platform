import React from 'react';
import DocumentUploadButton from '@/components/tenant/DocumentUploadButton';
import GrantManager, { type ApplicationData } from '@/components/tenant/GrantManager';
import ProfileForm from '@/components/tenant/ProfileForm';
import { Icon } from '@/components/ui/Icon';
import { ShareModalContainer } from '@/containers/sharing/ShareModalContainer';
import { DocumentsContainer } from '@/containers/vault/DocumentsContainer';
import type { Profile, SafeUser, ShareLinkSummary } from '@/types/codecs';
import { ActiveSharesView } from './ActiveSharesView';
import { isExpiringSoon } from './shareFormat';

export type VaultDashboardViewProps = {
  readonly user: SafeUser;
  readonly profile: Profile | null;
  readonly shareLinks: readonly ShareLinkSummary[];
  readonly applicationData: readonly ApplicationData[];
  readonly uploadedDocTypes: readonly string[];
};

function StatCard({
  label,
  value,
  delta,
}: {
  readonly label: string;
  readonly value: string;
  readonly delta?: string;
}) {
  return (
    <div className="stat-card">
      <span className="label">{label}</span>
      <span className="value">{value}</span>
      {delta && <span className="delta">{delta}</span>}
    </div>
  );
}

/**
 * VaultDashboardView — the tenant vault, rebuilt from design-files/vault.jsx.
 *
 * What changed from the design, and why (CONSTITUTION Rules 5 + 9): the
 * design renders every document as verified by a named provider ("Verified ·
 * Stripe Identity", "Linked · Plaid", "Pulled · Equifax"), a "Verified
 * facts" counter, and a "Keyring Identity" card asserting the tenant's ID
 * was confirmed. None of that can be legitimately produced — there is no
 * verification provider (TICKET-031) and Document has no
 * verified/source/verifiedAt column (TICKET-030, deferred specifically
 * because nothing could set them honestly). This view is built from facts
 * the platform actually observes instead: a document is uploaded or not,
 * with its real type and upload date; vault completeness comes from the
 * real `completionPercent`; a share is active/expired/revoked from real
 * `expiresAt`/`revokedAt`. No "Verified" pill appears anywhere in this tree.
 * The identity card and its avatar-photo sidebar are dropped entirely rather
 * than repurposed, since both are inseparable from that same fabricated
 * verification claim.
 *
 * References and per-application document grants (ProfileForm/GrantManager)
 * are real, already-shipped tenant features with no equivalent in
 * vault.jsx's design — they are kept below the redesigned sections rather
 * than deleted, since dropping working, constitution-governed functionality
 * is outside what TICKET-043/044 asked for. See the PR description for this
 * call-out.
 */
export function VaultDashboardView({
  user,
  profile,
  shareLinks,
  applicationData,
  uploadedDocTypes,
}: VaultDashboardViewProps) {
  const documents = profile?.documents ?? [];
  const completionPercent = profile?.completionPercent ?? 0;
  const activeShares = shareLinks.filter((s) => s.status === 'ACTIVE');
  const expiringSoonCount = activeShares.filter((s) => isExpiringSoon(s.expiresAt)).length;

  const shareTrigger = (
    <button type="button" className="btn btn-primary" style={{ padding: '10px 16px', fontSize: 13 }}>
      <Icon name="Share" size="sm" /> Share access
    </button>
  );

  return (
    // <main>, not <div>: this is the page's main landmark now that AppShell
    // supplies only the grid. `.main` carries the styling either way.
    <main className="main">
      <div className="banner">
        <span
          style={{
            width: 32,
            height: 32,
            borderRadius: 999,
            background: 'var(--color-sage)',
            color: 'white',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: '0 0 auto',
          }}
        >
          <Icon name="Check" size="sm" />
        </span>
        <div className="grow">
          <b>Welcome to your vault, {user.name}.</b>{' '}
          <span style={{ color: 'var(--fg-2)' }}>
            Add documents and share access with a landlord — they only see the facts you choose.
          </span>
        </div>
        <ShareModalContainer trigger={shareTrigger} />
      </div>

      <div className="main-head">
        <div>
          <div className="section-eyebrow" style={{ fontSize: 12 }}>
            My vault
          </div>
          <h1>Your vault.</h1>
          <p>Documents you control. Share access on your terms — revoke any time.</p>
        </div>
        <div className="main-head-actions">
          <DocumentUploadButton />
          <ShareModalContainer
            trigger={
              <button type="button" className="btn btn-primary">
                <Icon name="Share" size="sm" /> Share access
              </button>
            }
          />
        </div>
      </div>

      <div className="id-strip" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <StatCard label="Documents uploaded" value={String(documents.length)} />
        <StatCard
          label="Active shares"
          value={String(activeShares.length)}
          delta={expiringSoonCount > 0 ? `${expiringSoonCount} expiring within 24h` : undefined}
        />
        <StatCard
          label="Vault completeness"
          value={`${completionPercent}%`}
          delta={completionPercent < 100 ? 'Add more documents to complete your vault' : 'Complete'}
        />
      </div>

      <DocumentsContainer
        documents={documents}
        profileCreatedAt={profile?.createdAt ?? new Date().toISOString()}
        accountEmail={user.email}
      />

      <ActiveSharesView shareLinks={shareLinks} />

      {/* References and Applications & Access: existing, unchanged tenant
          features (see file header for why they're kept here). */}
      <div className="vault-section">
        <div className="vault-section-head">
          <div>
            <h2>References</h2>
            <div className="meta">People who can confirm your rental history.</div>
          </div>
        </div>
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 16 }}>Add a reference</h3>
          <ProfileForm profileId={profile?.id ?? null} />
        </div>
      </div>

      <div className="vault-section">
        <div className="vault-section-head">
          <div>
            <h2>Applications &amp; access</h2>
            <div className="meta">
              Control which landlords can see your documents for a specific application. You can revoke access
              at any time.
            </div>
          </div>
        </div>
        <GrantManager applications={applicationData} uploadedDocTypes={uploadedDocTypes} />
      </div>
    </main>
  );
}
