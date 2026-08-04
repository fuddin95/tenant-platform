import type { ProfileDocument } from '@/types/codecs';
import { documentTypeLabel } from './labels';

export type TimelineEntry = {
  readonly id: string;
  readonly dateLabel: string;
  readonly title: string;
  readonly sub: string;
  readonly kind: 'user' | 'system';
  readonly occurredAt: string;
};

const DATE_TIME_FMT = new Intl.DateTimeFormat('en-CA', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/**
 * Builds the vault's activity timeline from real, observed events only:
 * each document upload (a fact the platform actually recorded — kind
 * 'user', since the tenant did it) and profile creation (kind 'system').
 *
 * There is no audit-log feed wired into the vault yet (that is the
 * activity page's job, out of scope here) — CONSTITUTION (Rule 5): this
 * must not fabricate events to fill the timeline out, e.g. a fictional
 * "identity verified" or "reference confirmed" row. If there is only one
 * real event, the timeline shows one row.
 */
export function buildTimelineEntries(
  documents: readonly ProfileDocument[],
  profileCreatedAt: string,
  accountEmail: string,
): readonly TimelineEntry[] {
  const documentEntries: readonly TimelineEntry[] = documents.map((doc) => ({
    id: `doc-${doc.id}`,
    dateLabel: DATE_TIME_FMT.format(new Date(doc.uploadedAt)),
    title: `${documentTypeLabel(doc.type)} uploaded.`,
    sub: doc.fileName,
    kind: 'user' as const,
    occurredAt: doc.uploadedAt,
  }));

  const systemEntry: TimelineEntry = {
    id: 'profile-created',
    dateLabel: DATE_TIME_FMT.format(new Date(profileCreatedAt)),
    title: 'Vault created.',
    sub: `Account: ${accountEmail}`,
    kind: 'system',
    occurredAt: profileCreatedAt,
  };

  return [...documentEntries, systemEntry].sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
  );
}
