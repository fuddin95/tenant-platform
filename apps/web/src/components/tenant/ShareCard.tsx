import React from 'react';

export type ShareCardProps = {
  readonly name: string;
  readonly sub: string;
  readonly sharedItems: readonly string[];
  readonly expiresPct: number; // 0-1, where 1 = full bar
  readonly expiresLabel: string;
};

/**
 * ShareCard — a presentational card showing an active access grant.
 * Displays recipient name, property/listing, shared facts, and a progress bar
 * indicating time remaining before expiry.
 */
export function ShareCard({
  name,
  sub,
  sharedItems,
  expiresPct,
  expiresLabel,
}: ShareCardProps) {
  return (
    <div
      className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[color:var(--border-1)] bg-[color:var(--surface-1)] p-5"
      style={{
        borderColor: `var(--border-1)`,
        backgroundColor: `var(--surface-1)`,
      }}
    >
      {/* Header with name, sub, and Live badge */}
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div
            style={{
              fontSize: '14px',
              fontWeight: 500,
              color: `var(--fg-1)`,
              marginBottom: '2px',
            }}
          >
            {name}
          </div>
          <div
            style={{
              fontSize: '12.5px',
              color: `var(--fg-3)`,
            }}
          >
            {sub}
          </div>
        </div>

        {/* Live badge */}
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
          style={{
            background: `var(--color-sage-light)`,
            color: `var(--color-sage-dark)`,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: `var(--color-sage)`,
            }}
          />
          Live
        </span>
      </div>

      {/* Shared items section */}
      <div>
        <div
          style={{
            fontSize: '11px',
            fontWeight: 500,
            color: `var(--fg-3)`,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            marginBottom: '8px',
          }}
        >
          SHARED
        </div>
        <div className="flex flex-wrap gap-2">
          {sharedItems.map((item) => (
            <span
              key={item}
              className="rounded-full px-2.5 py-1 text-xs"
              style={{
                background: `var(--bg-2)`,
                color: `var(--fg-2)`,
                fontWeight: 500,
              }}
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Expiry meter and label */}
      <div>
        {/* Progress bar */}
        <div
          style={{
            position: 'relative',
            height: '4px',
            borderRadius: '999px',
            background: `var(--bg-3)`,
            overflow: 'hidden',
            marginBottom: '10px',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              background: `var(--color-sage)`,
              width: `${expiresPct * 100}%`,
              transition: 'width 200ms ease',
            }}
          />
        </div>

        {/* Footer with clock icon and expiry label */}
        <div
          className="flex items-center justify-between"
          style={{
            fontSize: '12px',
            color: `var(--fg-2)`,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            🕐 {expiresLabel}
          </span>
          <button
            className="rounded-full px-2.5 py-1 text-xs font-medium"
            style={{
              background: `var(--glass-soft)`,
              borderRadius: `var(--radius-md)`,
              border: `1px solid var(--glass-border)`,
              color: `var(--fg-1)`,
              cursor: 'pointer',
              fontSize: '12px',
              padding: '6px 12px',
            }}
          >
            🗑️ Revoke
          </button>
        </div>
      </div>
    </div>
  );
}
