import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentsView } from '../DocumentsView';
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

describe('DocumentsView', () => {
  it('shows an empty state when there are no documents', () => {
    render(
      <DocumentsView
        documents={[]}
        layout="cards"
        onLayoutChange={jest.fn()}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    expect(screen.getByText(/No documents uploaded yet/)).toBeInTheDocument();
  });

  it('renders a document tile per document in the cards layout', () => {
    const docs = [makeDoc({ id: 'doc-1' }), makeDoc({ id: 'doc-2', type: 'PROOF_OF_INCOME', fileName: 'paystub.pdf' })];

    render(
      <DocumentsView
        documents={docs}
        layout="cards"
        onLayoutChange={jest.fn()}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    expect(screen.getByText('Government ID')).toBeInTheDocument();
    expect(screen.getByText('Proof of Income')).toBeInTheDocument();
  });

  it('renders a row per document in the list layout', () => {
    const docs = [makeDoc()];

    render(
      <DocumentsView
        documents={docs}
        layout="list"
        onLayoutChange={jest.fn()}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    expect(screen.getByText('passport.pdf')).toBeInTheDocument();
  });

  it('renders the timeline layout via TimelineView', () => {
    const docs = [makeDoc()];

    render(
      <DocumentsView
        documents={docs}
        layout="timeline"
        onLayoutChange={jest.fn()}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    expect(screen.getByText('Government ID uploaded.')).toBeInTheDocument();
    expect(screen.getByText('Vault created.')).toBeInTheDocument();
  });

  it('calls onLayoutChange when a different tab is clicked', async () => {
    const onLayoutChange = jest.fn();
    render(
      <DocumentsView
        documents={[makeDoc()]}
        layout="cards"
        onLayoutChange={onLayoutChange}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    await userEvent.click(screen.getByRole('tab', { name: 'List' }));

    expect(onLayoutChange).toHaveBeenCalledWith('list');
  });

  // Constitution Rule 5: nothing renders a "Verified" claim for a document.
  it('never renders a "Verified" claim in any layout', () => {
    const docs = [makeDoc()];
    const { rerender } = render(
      <DocumentsView
        documents={docs}
        layout="cards"
        onLayoutChange={jest.fn()}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );
    expect(screen.queryByText(/Verified/)).not.toBeInTheDocument();

    rerender(
      <DocumentsView
        documents={docs}
        layout="list"
        onLayoutChange={jest.fn()}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );
    expect(screen.queryByText(/Verified/)).not.toBeInTheDocument();

    rerender(
      <DocumentsView
        documents={docs}
        layout="timeline"
        onLayoutChange={jest.fn()}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );
    expect(screen.queryByText(/Verified/)).not.toBeInTheDocument();
  });
});
