import React from 'react';
import { TimelineItem } from '@/components/tenant/TimelineItem';
import type { ProfileDocument } from '@/types/codecs';
import { buildTimelineEntries } from './timelineFormat';

export type TimelineViewProps = {
  readonly documents: readonly ProfileDocument[];
  readonly profileCreatedAt: string;
  readonly accountEmail: string;
};

/**
 * TimelineView — the "timeline" layout for vault documents: real, observed
 * events only (each document's upload, plus profile creation). See
 * views/vault/timelineFormat.ts for why this never fabricates an event.
 */
export function TimelineView({ documents, profileCreatedAt, accountEmail }: TimelineViewProps) {
  const entries = buildTimelineEntries(documents, profileCreatedAt, accountEmail);

  return (
    <div className="vault-timeline">
      {entries.map((entry) => (
        <TimelineItem
          key={entry.id}
          date={entry.dateLabel}
          title={entry.title}
          sub={entry.sub}
          kind={entry.kind}
        />
      ))}
    </div>
  );
}
