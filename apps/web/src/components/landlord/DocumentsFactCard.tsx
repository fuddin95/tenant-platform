import type { GrantedDocument, ApplicationGrant } from '@/types/codecs';
import DocumentViewButton from './DocumentViewButton';
import { DOCUMENT_TYPE_LABELS } from './documentLabels';

export type DocumentsFactCardProps = {
  readonly grant: ApplicationGrant | null;
  readonly documents: readonly GrantedDocument[];
};

const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });

/**
 * The "documents this applicant has shared" panel on the landlord's
 * applicant screen (TICKET-046), styled with the `.lv-*` fact-card classes.
 *
 * Facts only (Constitution Rule 5): a document's row shows what it *is* and
 * *when it was uploaded* — never a verification claim. The reference design
 * (design-files/share.jsx LandlordView) shows a "Verified" pill sourced from
 * Stripe Identity / Plaid / Equifax and a credit-range summary; none of that
 * exists (no verification provider — TICKET-031 — and no `verified`/`source`
 * columns — TICKET-030), so it is left out rather than invented.
 *
 * Opening a document routes through DocumentViewButton →
 * getDocumentViewUrlAction → the backend's GET /documents/:id/url, which
 * re-checks the grant and writes the DOCUMENT_VIEWED AuditEvent server-side
 * (Rules 2 + 3). This component never fetches a document URL itself.
 */
export default function DocumentsFactCard({ grant, documents }: DocumentsFactCardProps) {
  return (
    <div className="lv-fact lv-fact-wide">
      <div className="lv-fact-head">
        <div>
          <div className="lv-fact-eyebrow">Documents</div>
          <h3 className="lv-fact-title">
            {grant === null
              ? 'Access revoked'
              : documents.length === 0
                ? 'Nothing shared yet'
                : `${documents.length} document${documents.length === 1 ? '' : 's'} shared`}
          </h3>
        </div>
      </div>

      <div className="lv-fact-body">
        {grant === null ? (
          <p style={{ fontSize: 13.5, color: 'var(--fg-3)', margin: 0 }}>
            This applicant has revoked access. Their documents can no longer be opened.
          </p>
        ) : documents.length === 0 ? (
          <p style={{ fontSize: 13.5, color: 'var(--fg-3)', margin: 0 }}>
            No documents have been shared yet.
          </p>
        ) : (
          documents.map((doc) => (
            <div key={doc.id} className="lv-row" style={{ alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 14, color: 'var(--fg-1)', fontWeight: 500 }}>
                  {DOCUMENT_TYPE_LABELS[doc.type]}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--fg-3)', marginTop: 2 }}>
                  {doc.fileName} · Uploaded {dateFormatter.format(new Date(doc.uploadedAt))}
                </div>
              </div>
              <DocumentViewButton documentId={doc.id} grantId={grant.id} fileName={doc.fileName} />
            </div>
          ))
        )}
      </div>

      {grant !== null && (
        <div className="lv-fact-foot">Opening a document is recorded in the applicant&apos;s audit trail.</div>
      )}
    </div>
  );
}
