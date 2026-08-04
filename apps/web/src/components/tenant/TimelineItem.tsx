import React from 'react';

export type TimelineItemProps = {
  readonly date: string;
  readonly title: string;
  readonly sub: string;
  readonly kind: 'user' | 'system';
};

/**
 * TimelineItem — a presentational row for vault activity events. Renders the
 * design system's `.tl-item`/`.tl-date` classes (globals.css) rather than
 * ad-hoc Tailwind, so it picks up the connecting-line timeline treatment
 * that `.vault-timeline` (its expected parent) draws around it.
 *
 * CONSTITUTION (Rule 5 — facts only, no interpretation): the 'user' badge
 * used to read "Verified fact", implying the platform verified something it
 * never did (there is no verification provider — TICKET-031). The event
 * itself is a fact (a document was uploaded, a profile was created); the
 * badge below only distinguishes who caused it, tenant or system, and must
 * not claim more than that.
 */
export function TimelineItem({ date, title, sub, kind }: TimelineItemProps) {
  const isSystem = kind === 'system';

  return (
    <div className={`tl-item${isSystem ? ' system' : ''}`}>
      <div className="tl-date">{date}</div>
      <div className="body">
        <div style={{ fontWeight: 500 }}>{title}</div>
        <small>{sub}</small>
      </div>
      <span className="pill" style={{ fontSize: 11 }}>
        {isSystem ? 'System' : 'Document'}
      </span>
    </div>
  );
}
