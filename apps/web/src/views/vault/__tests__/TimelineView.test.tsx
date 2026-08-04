import React from 'react';
import { render, screen } from '@testing-library/react';
import { TimelineView } from '../TimelineView';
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

describe('TimelineView', () => {
  it('renders one row per document plus a system row for profile creation', () => {
    render(
      <TimelineView
        documents={[makeDoc()]}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    expect(screen.getByText('Government ID uploaded.')).toBeInTheDocument();
    expect(screen.getByText('Document')).toBeInTheDocument();
    expect(screen.getByText('Vault created.')).toBeInTheDocument();
    expect(screen.getByText('System')).toBeInTheDocument();
  });

  it('renders exactly the system row when there are no documents', () => {
    render(
      <TimelineView documents={[]} profileCreatedAt="2026-04-20T09:00:00.000Z" accountEmail="alex@example.ca" />
    );

    expect(screen.getByText('Vault created.')).toBeInTheDocument();
    expect(screen.queryByText('Document')).not.toBeInTheDocument();
  });
});
