import { headers } from 'next/headers';
import { validateShareToken } from '@/app/v/[token]/validateToken';
import { Icon } from '@/components/ui/Icon';
import AccessRulesPanel from '@/components/landlord/AccessRulesPanel';

export type ShareTokenContainerProps = {
  readonly token: string;
};

const FACT_LABELS: Record<string, string> = {
  IDENTITY: 'Identity',
  INCOME: 'Income & Employment',
  RENTAL_HISTORY: 'Rental History',
  REFERENCES: 'References',
  CREDIT: 'Credit',
};

const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * The public share-token recipient view (TICKET-046, `/v/[token]`) — the
 * most constitution-sensitive public route in the app.
 *
 * `validateShareToken` (apps/web/src/app/v/[token]/validateToken.ts)
 * deliberately contains no access-control logic of its own: the hash
 * lookup, revocation check, expiry check, and the LINK_VIEWED audit write
 * all live server-side in the backend (Rules 3 + 4), and there is a test
 * (apps/web/src/app/v/__tests__/validateToken.test.ts) asserting exactly
 * that. This container renders the backend's verdict verbatim — it does not
 * re-derive or second-guess "revoked" vs "expired" vs "not_found" itself.
 *
 * `not_found` and `revoked` render identically on purpose (an existing,
 * unchanged behaviour this container preserves): telling an attacker "that
 * token never existed" vs "that token was revoked" is itself information
 * they should not get by probing tokens.
 */
export default async function ShareTokenContainer({ token }: ShareTokenContainerProps) {
  const ip = headers().get('x-forwarded-for') ?? 'unknown';
  const result = await validateShareToken(token, ip);

  if (result.status === 'not_found' || result.status === 'revoked') {
    return (
      <UnavailablePanel
        heading="Access ended."
        body="This share link is not available. It may have been revoked, or it may never have existed."
      />
    );
  }

  if (result.status === 'expired') {
    return <UnavailablePanel heading="Link expired." body="This share link has expired." />;
  }

  const { shareLink } = result;

  return (
    <div className="lv-page">
      <div className="lv-profile">
        <div
          className="lv-profile-photo"
          aria-hidden="true"
          style={{
            background: 'linear-gradient(135deg, var(--color-sage), var(--color-sage-dark))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
          }}
        >
          <Icon name="Vault" size="lg" aria-hidden />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            {shareLink.allowedFacts.map((fact) => (
              <span key={fact} className="pill pill-sage">
                <Icon name="Check" size="xs" aria-hidden /> {FACT_LABELS[fact] ?? fact}
              </span>
            ))}
          </div>
          <h1 className="serif" style={{ fontSize: 40, margin: '0 0 6px' }}>
            Shared with you
          </h1>
          <p style={{ color: 'var(--fg-2)', fontSize: 15, margin: 0 }}>
            Recipient: {shareLink.recipientName} ({shareLink.recipientEmail})
          </p>
        </div>
      </div>

      <div className="lv-fact" style={{ marginBottom: 24 }}>
        <div className="lv-fact-head">
          <div>
            <div className="lv-fact-eyebrow">Access window</div>
            <h3 className="lv-fact-title">Live</h3>
          </div>
        </div>
        <div className="lv-fact-body">
          <div className="lv-row">
            <span className="lv-label">Expires</span>
            <span className="lv-value">{dateFormatter.format(shareLink.expiresAt)}</span>
          </div>
          <div className="lv-row">
            <span className="lv-label">First viewed</span>
            <span className="lv-value">
              {shareLink.viewedAt ? dateFormatter.format(shareLink.viewedAt) : 'This view'}
            </span>
          </div>
        </div>
        <div className="lv-fact-foot">
          <Icon name="Eye" size="xs" aria-hidden /> This visit has been recorded in the tenant&apos;s
          audit trail.
        </div>
      </div>

      {/* Document viewing for share-link recipients (as opposed to a
          landlord's application-scoped grant, covered by
          DocumentsFactCard) is not built yet — there is no endpoint that
          resolves a validated share token to a document list. Rather than
          fake a document grid, this says so plainly. */}
      <div className="lv-fact" style={{ marginBottom: 24 }}>
        <p style={{ fontSize: 13.5, color: 'var(--fg-3)', margin: 0 }}>Document viewer coming soon.</p>
      </div>

      <AccessRulesPanel />
    </div>
  );
}

function UnavailablePanel({ heading, body }: { readonly heading: string; readonly body: string }) {
  return (
    <div className="lv-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <div style={{ textAlign: 'center', maxWidth: 440 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 999,
            background: 'var(--glass)',
            border: '1px solid var(--glass-border)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
            color: 'var(--color-danger)',
          }}
        >
          <Icon name="Lock" size="lg" aria-hidden />
        </div>
        <h1 className="serif" style={{ fontSize: 34, margin: '0 0 10px' }}>
          {heading}
        </h1>
        <p style={{ color: 'var(--fg-2)', fontSize: 15, lineHeight: 1.5, margin: 0 }}>{body}</p>
      </div>
    </div>
  );
}
