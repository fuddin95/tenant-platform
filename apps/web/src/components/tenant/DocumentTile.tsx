import React from 'react';
import { Icon } from '@/components/ui/Icon';

export type DocumentTileProps = {
  /** Human label for the document type, e.g. "Government ID". */
  readonly typeLabel: string;
  readonly fileName: string;
  /** Pre-formatted, e.g. "Uploaded Apr 22, 2026". */
  readonly uploadedAtLabel: string;
};

/**
 * DocumentTile — a presentational card for a single uploaded document.
 *
 * CONSTITUTION (Rule 5 — facts only, no interpretation; Rule 9 — mandatory
 * source attribution): this used to accept `verified`/`source` props and
 * render a "Verified" pill sourced from a fictional provider (Stripe
 * Identity, Plaid, Equifax). Nothing in the schema can legitimately produce
 * that claim — there is no verification provider (TICKET-031) and Document
 * has no `verified`/`source`/`verifiedAt` column (TICKET-030). The only fact
 * this tile may assert is the one the platform actually observed: the
 * document was uploaded, with its real type and upload date.
 */
export function DocumentTile({ typeLabel, fileName, uploadedAtLabel }: DocumentTileProps) {
  return (
    <div className="doc-tile">
      <div className="doc-tile-thumb">
        <div className="stripe" />
        <div
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: 14,
            padding: '10px 12px',
            background: 'var(--bg-1)',
            borderRadius: 10,
            fontSize: '11.5px',
            color: 'var(--fg-2)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontFamily: 'var(--font-mono)' }}>{typeLabel.toUpperCase()}</span>
        </div>
      </div>

      <div className="doc-tile-meta">
        <div style={{ flex: 1 }}>
          <b>{typeLabel}</b>
          <small>
            {fileName} · {uploadedAtLabel}
          </small>
        </div>
        <span className="pill pill-sage" style={{ padding: '3px 8px', fontSize: 11 }}>
          <Icon name="Check" size="xs" /> Uploaded
        </span>
      </div>
    </div>
  );
}
