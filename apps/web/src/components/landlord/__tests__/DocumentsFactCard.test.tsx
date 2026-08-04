import React from 'react';
import { render, screen } from '@testing-library/react';
import DocumentsFactCard from '../DocumentsFactCard';
import type { GrantedDocument, ApplicationGrant } from '@/types/codecs';

const grant: ApplicationGrant = {
  id: 'grant-1',
  expiresAt: '2099-01-01T00:00:00.000Z',
  allowedDocs: ['GOVERNMENT_ID'],
};

const doc: GrantedDocument = {
  id: 'doc-1',
  type: 'GOVERNMENT_ID',
  fileName: 'passport.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 1024,
  uploadedAt: '2026-04-25T10:00:00.000Z',
};

describe('DocumentsFactCard', () => {
  it('shows a revoked message and no document rows when the grant is null', () => {
    render(<DocumentsFactCard grant={null} documents={[]} />);

    expect(screen.getByText('Access revoked')).toBeInTheDocument();
    expect(
      screen.getByText(/revoked access\. Their documents can no longer be opened\./),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /view/i })).not.toBeInTheDocument();
  });

  it('shows an empty message when the grant is active but nothing has been shared', () => {
    render(<DocumentsFactCard grant={grant} documents={[]} />);

    expect(screen.getByText('Nothing shared yet')).toBeInTheDocument();
    expect(screen.getByText('No documents have been shared yet.')).toBeInTheDocument();
  });

  it('lists each shared document with its type, file name, upload date and a view action', () => {
    render(<DocumentsFactCard grant={grant} documents={[doc]} />);

    expect(screen.getByText('1 document shared')).toBeInTheDocument();
    expect(screen.getByText('Government ID')).toBeInTheDocument();
    expect(screen.getByText(/passport\.pdf/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View passport.pdf' })).toBeInTheDocument();
    expect(screen.getByText(/recorded in the applicant's audit trail/)).toBeInTheDocument();
  });

  it('pluralizes the document count for more than one document', () => {
    const secondDoc: GrantedDocument = { ...doc, id: 'doc-2', fileName: 'paystub.pdf' };
    render(<DocumentsFactCard grant={grant} documents={[doc, secondDoc]} />);

    expect(screen.getByText('2 documents shared')).toBeInTheDocument();
  });
});
