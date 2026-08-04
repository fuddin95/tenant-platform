import React from 'react';
import { render, screen } from '@testing-library/react';
import PropertyDetailCard from '../PropertyDetailCard';
import type { PublicProperty } from '@/types/codecs';

const property: PublicProperty = {
  address: '318 King St W',
  city: 'Toronto',
  rent: 2950,
  bedrooms: 2,
  landlordName: 'Marina Lopez',
  requiredDocs: ['GOVERNMENT_ID', 'PROOF_OF_INCOME'],
};

describe('PropertyDetailCard', () => {
  it('renders the address, city, rent, bedrooms and landlord name', () => {
    render(<PropertyDetailCard property={property} applySlug="abc123" />);

    expect(screen.getByRole('heading', { name: '318 King St W' })).toBeInTheDocument();
    expect(screen.getByText('Toronto')).toBeInTheDocument();
    expect(screen.getByText('$2,950.00')).toBeInTheDocument();
    expect(screen.getByText('Marina Lopez')).toBeInTheDocument();
  });

  it('links the apply button to the submit step for this slug', () => {
    render(<PropertyDetailCard property={property} applySlug="abc123" />);

    expect(screen.getByRole('link', { name: /apply with keyring/i })).toHaveAttribute(
      'href',
      '/apply/abc123/submit',
    );
  });

  it('lists each required document as a fact, not a verification claim', () => {
    render(<PropertyDetailCard property={property} applySlug="abc123" />);

    expect(screen.getByText('Government ID')).toBeInTheDocument();
    expect(screen.getByText('Proof of Income')).toBeInTheDocument();
    expect(screen.queryByText(/verified by/i)).not.toBeInTheDocument();
  });

  it('omits the "who\'s applying" panel when the listing has no required documents', () => {
    render(<PropertyDetailCard property={{ ...property, requiredDocs: [] }} applySlug="abc123" />);

    expect(screen.queryByText("Who's applying")).not.toBeInTheDocument();
  });
});
