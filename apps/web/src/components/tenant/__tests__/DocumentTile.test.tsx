import React from 'react';
import { render, screen } from '@testing-library/react';
import { DocumentTile } from '../DocumentTile';

describe('DocumentTile', () => {
  it('renders with all provided props', () => {
    render(
      <DocumentTile
        name="Passport · Canada"
        kind="Identity"
        verified={true}
        when="Verified just now"
        source="Stripe Identity"
      />
    );

    expect(screen.getByText('Passport · Canada')).toBeInTheDocument();
    expect(screen.getByText(/IDENTITY/)).toBeInTheDocument();
    expect(screen.getByText(/Verified just now/)).toBeInTheDocument();
    expect(screen.getByText(/Stripe Identity/)).toBeInTheDocument();
  });

  it('shows Verified badge and checkmark when verified is true', () => {
    render(
      <DocumentTile
        name="Income · TD Direct Deposit"
        kind="Income"
        verified={true}
        when="Linked Apr 22"
        source="Plaid"
      />
    );

    const verifiedBadges = screen.getAllByText(/Verified/);
    expect(verifiedBadges.length).toBeGreaterThan(0);
  });

  it('shows Pending badge when verified is false', () => {
    render(
      <DocumentTile
        name="Tenant insurance"
        kind="Insurance"
        verified={false}
        when="Add when you sign"
        source="—"
      />
    );

    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('displays metadata correctly formatted', () => {
    render(
      <DocumentTile
        name="Rental history · 88 Bathurst"
        kind="History"
        verified={true}
        when="12 mo · on time"
        source="Landlord-confirmed"
      />
    );

    expect(screen.getByText(/12 mo · on time · Landlord-confirmed/)).toBeInTheDocument();
  });
});
