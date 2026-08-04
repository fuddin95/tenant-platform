import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentsContainer } from '../DocumentsContainer';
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

describe('DocumentsContainer', () => {
  it('defaults to the cards layout', () => {
    render(
      <DocumentsContainer
        documents={[makeDoc()]}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    expect(screen.getByRole('tab', { name: 'Cards' })).toHaveAttribute('aria-selected', 'true');
  });

  it('switches to the list layout when the List tab is clicked, and back', async () => {
    render(
      <DocumentsContainer
        documents={[makeDoc()]}
        profileCreatedAt="2026-04-20T09:00:00.000Z"
        accountEmail="alex@example.ca"
      />
    );

    await userEvent.click(screen.getByRole('tab', { name: 'List' }));
    expect(screen.getByRole('tab', { name: 'List' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Cards' })).toHaveAttribute('aria-selected', 'false');

    await userEvent.click(screen.getByRole('tab', { name: 'Timeline' }));
    expect(screen.getByText('Government ID uploaded.')).toBeInTheDocument();
  });
});
