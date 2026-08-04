import { buildTimelineEntries } from '../timelineFormat';
import type { ProfileDocument } from '@/types/codecs';

function makeDoc(overrides: Partial<ProfileDocument> = {}): ProfileDocument {
  return {
    id: 'doc-1',
    profileId: 'profile-1',
    type: 'GOVERNMENT_ID',
    fileName: 'passport.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    replacedAt: null,
    uploadedAt: '2026-04-22T10:42:00.000Z',
    ...overrides,
  };
}

describe('buildTimelineEntries', () => {
  it('includes one entry per document, plus a system entry for profile creation', () => {
    const docs = [makeDoc({ id: 'doc-1' }), makeDoc({ id: 'doc-2', type: 'PROOF_OF_INCOME' })];

    const entries = buildTimelineEntries(docs, '2026-04-20T09:00:00.000Z', 'alex@example.ca');

    expect(entries).toHaveLength(3);
    expect(entries.filter((e) => e.kind === 'system')).toHaveLength(1);
    expect(entries.filter((e) => e.kind === 'user')).toHaveLength(2);
  });

  it('sorts entries most-recent first', () => {
    const docs = [
      makeDoc({ id: 'doc-early', uploadedAt: '2026-04-21T10:00:00.000Z' }),
      makeDoc({ id: 'doc-late', uploadedAt: '2026-04-23T10:00:00.000Z' }),
    ];

    const entries = buildTimelineEntries(docs, '2026-04-20T09:00:00.000Z', 'alex@example.ca');

    expect(entries.map((e) => e.id)).toEqual(['doc-doc-late', 'doc-doc-early', 'profile-created']);
  });

  it('labels a document entry with its real type and file name — no fabricated verification claim', () => {
    const docs = [makeDoc({ type: 'GOVERNMENT_ID', fileName: 'passport.pdf' })];

    const [entry] = buildTimelineEntries(docs, '2026-04-20T09:00:00.000Z', 'alex@example.ca');

    expect(entry?.title).toBe('Government ID uploaded.');
    expect(entry?.sub).toBe('passport.pdf');
    expect(entry?.kind).toBe('user');
    expect(JSON.stringify(entry)).not.toMatch(/verif/i);
  });

  it('produces exactly one entry when there are no documents', () => {
    const entries = buildTimelineEntries([], '2026-04-20T09:00:00.000Z', 'alex@example.ca');

    expect(entries).toHaveLength(1);
    expect(entries[0]?.kind).toBe('system');
    expect(entries[0]?.sub).toBe('Account: alex@example.ca');
  });
});
