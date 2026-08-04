import React from 'react';
import { DocumentTile } from '@/components/tenant/DocumentTile';
import type { ProfileDocument } from '@/types/codecs';
import { documentTypeLabel } from './labels';
import { TimelineView } from './TimelineView';

export type DocumentsLayout = 'cards' | 'list' | 'timeline';

export type DocumentsViewProps = {
  readonly documents: readonly ProfileDocument[];
  readonly layout: DocumentsLayout;
  readonly onLayoutChange: (layout: DocumentsLayout) => void;
  readonly profileCreatedAt: string;
  readonly accountEmail: string;
};

const LAYOUT_OPTIONS: ReadonlyArray<{ readonly key: DocumentsLayout; readonly label: string }> = [
  { key: 'cards', label: 'Cards' },
  { key: 'list', label: 'List' },
  { key: 'timeline', label: 'Timeline' },
];

const UPLOADED_FMT = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });

function LayoutSwitcher({
  layout,
  onLayoutChange,
}: {
  readonly layout: DocumentsLayout;
  readonly onLayoutChange: (layout: DocumentsLayout) => void;
}) {
  return (
    <div
      style={{
        display: 'inline-flex',
        padding: 4,
        background: 'var(--bg-2)',
        borderRadius: 10,
        border: '1px solid var(--border-1)',
      }}
      role="tablist"
      aria-label="Document layout"
    >
      {LAYOUT_OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          role="tab"
          aria-selected={layout === opt.key}
          onClick={() => onLayoutChange(opt.key)}
          style={{
            padding: '7px 14px',
            borderRadius: 8,
            border: 0,
            background: layout === opt.key ? 'var(--bg-1)' : 'transparent',
            boxShadow: layout === opt.key ? 'var(--shadow-sm)' : 'none',
            color: layout === opt.key ? 'var(--fg-1)' : 'var(--fg-2)',
            fontSize: 13,
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function DocumentsCards({ documents }: { readonly documents: readonly ProfileDocument[] }) {
  return (
    <div className="vault-cards">
      {documents.map((doc) => (
        <DocumentTile
          key={doc.id}
          typeLabel={documentTypeLabel(doc.type)}
          fileName={doc.fileName}
          uploadedAtLabel={`Uploaded ${UPLOADED_FMT.format(new Date(doc.uploadedAt))}`}
        />
      ))}
    </div>
  );
}

function DocumentsList({ documents }: { readonly documents: readonly ProfileDocument[] }) {
  return (
    <div className="vault-list">
      <div className="vault-row head">
        <span />
        <span>Document</span>
        <span>Type</span>
        <span>File</span>
        <span>Uploaded</span>
        <span />
      </div>
      {documents.map((doc) => (
        <div key={doc.id} className="vault-row">
          <span className="docglyph" />
          <div>
            <div style={{ fontWeight: 500 }}>{documentTypeLabel(doc.type)}</div>
          </div>
          <span style={{ color: 'var(--fg-2)' }}>{documentTypeLabel(doc.type)}</span>
          <span style={{ color: 'var(--fg-2)', fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>
            {doc.fileName}
          </span>
          <span style={{ color: 'var(--fg-3)' }}>{UPLOADED_FMT.format(new Date(doc.uploadedAt))}</span>
          <span />
        </div>
      ))}
    </div>
  );
}

/**
 * DocumentsView — the "Documents" vault section: a layout switcher (cards /
 * list / timeline) over the tenant's real uploaded documents. Layout choice
 * is owned by containers/vault/DocumentsContainer.tsx; this component is a
 * pure function of the current layout + document list.
 */
export function DocumentsView({
  documents,
  layout,
  onLayoutChange,
  profileCreatedAt,
  accountEmail,
}: DocumentsViewProps) {
  return (
    <div className="vault-section">
      <div className="vault-section-head">
        <div>
          <h2>Documents</h2>
          <div className="meta">Documents you&apos;ve uploaded, with the date you uploaded them.</div>
        </div>
        <LayoutSwitcher layout={layout} onLayoutChange={onLayoutChange} />
      </div>

      {documents.length === 0 ? (
        <p style={{ fontSize: 14, color: 'var(--fg-2)' }}>
          No documents uploaded yet. Use &quot;Add document&quot; above to get started.
        </p>
      ) : (
        <>
          {layout === 'cards' && <DocumentsCards documents={documents} />}
          {layout === 'list' && <DocumentsList documents={documents} />}
          {layout === 'timeline' && (
            <TimelineView
              documents={documents}
              profileCreatedAt={profileCreatedAt}
              accountEmail={accountEmail}
            />
          )}
        </>
      )}
    </div>
  );
}
