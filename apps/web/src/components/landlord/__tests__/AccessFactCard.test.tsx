import React from 'react';
import { render, screen } from '@testing-library/react';
import AccessFactCard from '../AccessFactCard';
import type { ApplicationGrant } from '@/types/codecs';

describe('AccessFactCard', () => {
  it('shows a revoked message when the grant is null', () => {
    render(<AccessFactCard grant={null} />);

    expect(screen.getByText('Revoked')).toBeInTheDocument();
    expect(screen.getByText(/revoked this grant/)).toBeInTheDocument();
  });

  it('shows the expiry date and covered document types for an active grant', () => {
    const grant: ApplicationGrant = {
      id: 'grant-1',
      expiresAt: '2026-05-02T00:00:00.000Z',
      allowedDocs: ['GOVERNMENT_ID', 'PROOF_OF_INCOME'],
    };
    render(<AccessFactCard grant={grant} />);

    expect(screen.getByText('Grant details')).toBeInTheDocument();
    expect(screen.getByText('Government ID, Proof of Income')).toBeInTheDocument();
  });
});
