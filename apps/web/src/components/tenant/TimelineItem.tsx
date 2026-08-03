import React from 'react';

export type TimelineItemProps = {
  readonly date: string;
  readonly title: string;
  readonly sub: string;
  readonly kind: 'user' | 'system';
};

/**
 * TimelineItem — a presentational row for audit trail events.
 * Displays a date, title, subtitle, and classification (user action vs system event).
 */
export function TimelineItem({
  date,
  title,
  sub,
  kind,
}: TimelineItemProps) {
  const isSystem = kind === 'system';

  return (
    <div
      className="flex gap-4 border-b border-[color:var(--border-1)] py-4 last:border-b-0"
      style={{
        borderBottomColor: `var(--border-1)`,
      }}
    >
      {/* Date column */}
      <div
        style={{
          flex: '0 0 140px',
          fontSize: '12px',
          color: `var(--fg-3)`,
          fontWeight: 500,
        }}
      >
        {date}
      </div>

      {/* Content column */}
      <div className="flex-1">
        <div
          style={{
            fontSize: '14px',
            fontWeight: 500,
            color: `var(--fg-1)`,
            marginBottom: '4px',
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: '12px',
            color: `var(--fg-3)`,
            lineHeight: 1.4,
          }}
        >
          {sub}
        </div>
      </div>

      {/* Kind badge */}
      <span
        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium"
        style={{
          background: isSystem ? `var(--bg-2)` : `var(--color-sage-light)`,
          color: isSystem ? `var(--fg-2)` : `var(--color-sage-dark)`,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        {isSystem ? 'System' : 'Verified fact'}
      </span>
    </div>
  );
}
