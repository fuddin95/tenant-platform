import React from 'react';

export type DocumentTileProps = {
  readonly name: string;
  readonly kind: string;
  readonly verified: boolean;
  readonly when: string;
  readonly source: string;
};

/**
 * DocumentTile — a presentational card showing a single document/fact.
 * Displays verification status via a pill badge and document metadata.
 */
export function DocumentTile({
  name,
  kind,
  verified,
  when,
  source,
}: DocumentTileProps) {
  return (
    <div
      className="flex flex-col rounded-[var(--radius-lg)] border border-[color:var(--border-1)] bg-[color:var(--surface-1)] p-4 shadow-sm"
      style={{
        borderColor: `var(--border-1)`,
        backgroundColor: `var(--surface-1)`,
      }}
    >
      {/* Thumbnail stripe with type badge */}
      <div
        className="relative mb-4 w-full"
        style={{
          aspectRatio: '16 / 9',
          borderRadius: `var(--radius-md)`,
          overflow: 'hidden',
          background: 'linear-gradient(135deg, var(--liq-1) 0%, var(--liq-2) 100%)',
        }}
      >
        {/* Type badge in corner */}
        <div
          className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-[10px] px-3 py-2.5 text-xs"
          style={{
            background: `var(--bg-1)`,
            fontSize: '11.5px',
            boxShadow: `var(--shadow-sm)`,
          }}
        >
          <span
            style={{
              fontFamily: `var(--font-mono)`,
              color: `var(--fg-2)`,
              fontWeight: 500,
            }}
          >
            {kind.toUpperCase()}
          </span>
          {verified && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                color: `var(--color-sage-dark)`,
                fontSize: '11.5px',
              }}
            >
              ✓ Verified
            </span>
          )}
        </div>
      </div>

      {/* Metadata section */}
      <div className="flex flex-1 items-start justify-between gap-3">
        <div className="flex-1">
          <div
            style={{
              fontSize: '14px',
              fontWeight: 500,
              color: `var(--fg-1)`,
              marginBottom: '4px',
            }}
          >
            {name}
          </div>
          <div
            style={{
              fontSize: '12px',
              color: `var(--fg-3)`,
              lineHeight: 1.4,
            }}
          >
            {when} · {source}
          </div>
        </div>

        {/* Verification pill */}
        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium"
          style={{
            background: verified ? `var(--color-sage-light)` : `var(--bg-2)`,
            color: verified ? `var(--color-sage-dark)` : `var(--fg-2)`,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {verified && '✓'} {verified ? 'Verified' : 'Pending'}
        </span>
      </div>
    </div>
  );
}
