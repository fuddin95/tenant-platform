import React from 'react';
import { render, screen } from '@testing-library/react';
import { ShareCard } from '../ShareCard';

describe('ShareCard', () => {
  it('renders with all provided props', () => {
    render(
      <ShareCard
        name="Sam Chen"
        sub="Listing · 1224 Queen St W"
        sharedItems={['Identity', 'Income']}
        expiresPct={0.55}
        expiresLabel="Expires in 13h 22m"
      />
    );

    expect(screen.getByText('Sam Chen')).toBeInTheDocument();
    expect(screen.getByText(/1224 Queen St W/)).toBeInTheDocument();
    expect(screen.getByText('Identity')).toBeInTheDocument();
    expect(screen.getByText('Income')).toBeInTheDocument();
    expect(screen.getByText(/Expires in 13h 22m/)).toBeInTheDocument();
  });

  it('displays Live badge', () => {
    render(
      <ShareCard
        name="Test Recipient"
        sub="Test Property"
        sharedItems={['Identity']}
        expiresPct={0.5}
        expiresLabel="Expires in 3 days"
      />
    );

    expect(screen.getByText('Live')).toBeInTheDocument();
  });

  it('renders all shared items', () => {
    const items = ['Identity', 'Income', 'Rental history', 'References'];
    render(
      <ShareCard
        name="Maya Patel · Roost Realty"
        sub="Application · 514 Dundas E"
        sharedItems={items}
        expiresPct={0.85}
        expiresLabel="Expires in 6 days"
      />
    );

    items.forEach((item) => {
      expect(screen.getByText(item)).toBeInTheDocument();
    });
  });

  it('shows SHARED section label', () => {
    render(
      <ShareCard
        name="Test"
        sub="Test"
        sharedItems={['Identity']}
        expiresPct={0.5}
        expiresLabel="Test"
      />
    );

    expect(screen.getByText('SHARED')).toBeInTheDocument();
  });

  // Constitution Rule 4: revocation is backend-enforced and "UI-only revocation is a bug".
  // ShareCard is presentational and deliberately renders NO revoke control — a button
  // here with no wired action would let a tenant believe access was cut when it was not.
  // Real revocation lives in GrantManager, which posts to revokeGrantAction.
  it('renders no revoke control', () => {
    render(
      <ShareCard
        name="Test"
        sub="Test"
        sharedItems={['Identity']}
        expiresPct={0.5}
        expiresLabel="Test"
      />
    );

    expect(screen.queryByText(/Revoke/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
