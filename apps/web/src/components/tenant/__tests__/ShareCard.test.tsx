import React from 'react';
import { render, screen } from '@testing-library/react';
import { ShareCard } from '../ShareCard';

describe('ShareCard', () => {
  it('renders with all provided props', () => {
    render(
      <ShareCard
        name="Sam Chen"
        sub="Landlord · sam@example.com"
        sharedItems={['Identity', 'Income']}
        status="ACTIVE"
        expiresPct={0.55}
        expiresLabel="Expires in 13h 22m"
      />
    );

    expect(screen.getByText('Sam Chen')).toBeInTheDocument();
    expect(screen.getByText(/sam@example\.com/)).toBeInTheDocument();
    expect(screen.getByText('Identity')).toBeInTheDocument();
    expect(screen.getByText('Income')).toBeInTheDocument();
    expect(screen.getByText(/Expires in 13h 22m/)).toBeInTheDocument();
  });

  it('shows a Live badge for an active share', () => {
    render(
      <ShareCard
        name="Test Recipient"
        sub="Test relation"
        sharedItems={['Identity']}
        status="ACTIVE"
        expiresPct={0.5}
        expiresLabel="Expires in 3 days"
      />
    );

    expect(screen.getByText('Live')).toBeInTheDocument();
  });

  it('shows an Expired badge and hides the expiry meter for an expired share', () => {
    render(
      <ShareCard
        name="Test Recipient"
        sub="Test relation"
        sharedItems={['Identity']}
        status="EXPIRED"
        expiresPct={0}
        expiresLabel="Expired"
      />
    );

    expect(screen.getByText('Expired')).toBeInTheDocument();
    expect(screen.queryByText(/Expires in/)).not.toBeInTheDocument();
  });

  it('shows a Revoked badge for a revoked share', () => {
    render(
      <ShareCard
        name="Test Recipient"
        sub="Test relation"
        sharedItems={['Identity']}
        status="REVOKED"
        expiresPct={0}
        expiresLabel="Revoked"
      />
    );

    expect(screen.getByText('Revoked')).toBeInTheDocument();
  });

  it('renders all shared items', () => {
    const items = ['Identity', 'Income', 'Rental history', 'References'];
    render(
      <ShareCard
        name="Maya Patel · Roost Realty"
        sub="Realtor"
        sharedItems={items}
        status="ACTIVE"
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
        status="ACTIVE"
        expiresPct={0.5}
        expiresLabel="Test"
      />
    );

    expect(screen.getByText('SHARED')).toBeInTheDocument();
  });

  // Constitution Rule 4: revocation is backend-enforced and "UI-only
  // revocation is a bug". ShareCard is presentational and by default renders
  // NO revoke control — a button here with no wired action would let a
  // tenant believe access was cut when it was not. A working control is
  // only ever supplied by the caller via `revokeSlot`, already wired to the
  // real server action (see containers/sharing/RevokeShareLinkContainer.tsx).
  it('renders no revoke control when revokeSlot is omitted', () => {
    render(
      <ShareCard
        name="Test"
        sub="Test"
        sharedItems={['Identity']}
        status="ACTIVE"
        expiresPct={0.5}
        expiresLabel="Test"
      />
    );

    expect(screen.queryByText(/Revoke/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders the supplied revokeSlot for an active share', () => {
    render(
      <ShareCard
        name="Test"
        sub="Test"
        sharedItems={['Identity']}
        status="ACTIVE"
        expiresPct={0.5}
        expiresLabel="Test"
        revokeSlot={<button type="button">Revoke</button>}
      />
    );

    expect(screen.getByRole('button', { name: 'Revoke' })).toBeInTheDocument();
  });
});
