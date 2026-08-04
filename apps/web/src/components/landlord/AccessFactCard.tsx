import type { ApplicationGrant } from '@/types/codecs';
import { Icon } from '@/components/ui/Icon';
import { DOCUMENT_TYPE_LABELS } from './documentLabels';

export type AccessFactCardProps = {
  readonly grant: ApplicationGrant | null;
};

const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * Shows the AccessGrant's own facts — expiry and which document types it
 * covers — never an interpretation of them (Constitution Rule 5). Whether
 * the grant is still enforceable is re-checked server-side on every document
 * open (Rule 4); this card is read-only display, not a gate.
 */
export default function AccessFactCard({ grant }: AccessFactCardProps) {
  return (
    <div className="lv-fact">
      <div className="lv-fact-head">
        <div>
          <div className="lv-fact-eyebrow">Access</div>
          <h3 className="lv-fact-title">{grant === null ? 'Revoked' : 'Grant details'}</h3>
        </div>
      </div>
      <div className="lv-fact-body">
        {grant === null ? (
          <p style={{ fontSize: 13.5, color: 'var(--fg-3)', margin: 0 }}>
            <Icon name="Lock" size="xs" aria-hidden /> The applicant revoked this grant. Documents are no
            longer reachable.
          </p>
        ) : (
          <>
            <div className="lv-row">
              <span className="lv-label">Expires</span>
              <span className="lv-value">{dateFormatter.format(new Date(grant.expiresAt))}</span>
            </div>
            <div className="lv-row">
              <span className="lv-label">Covers</span>
              <span className="lv-value" style={{ textAlign: 'right' }}>
                {grant.allowedDocs.map((doc) => DOCUMENT_TYPE_LABELS[doc]).join(', ')}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
