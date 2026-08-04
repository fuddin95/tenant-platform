import React from 'react';
import { render, screen } from '@testing-library/react';
import PropertyCard from '../PropertyCard';
import type { PropertyWithCount } from '@/types/codecs';

const baseProperty: PropertyWithCount = {
  id: 'prop-1',
  landlordId: 'landlord-1',
  address: '318 King St W',
  unitNumber: null,
  city: 'Toronto',
  rent: 2950,
  bedrooms: 2,
  applySlug: 'abc123',
  status: 'ACTIVE',
  requiredDocs: ['GOVERNMENT_ID', 'PROOF_OF_INCOME'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  applicationCount: 3,
};

describe('PropertyCard', () => {
  it('renders address, city and formatted rent', () => {
    render(<PropertyCard property={baseProperty} />);

    expect(screen.getByText('318 King St W')).toBeInTheDocument();
    expect(screen.getByText('Toronto')).toBeInTheDocument();
    expect(screen.getByText('$2,950')).toBeInTheDocument();
  });

  it('appends the unit number when present', () => {
    render(<PropertyCard property={{ ...baseProperty, unitNumber: '204' }} />);
    expect(screen.getByText('318 King St W, 204')).toBeInTheDocument();
  });

  it('links to the public apply page for this listing', () => {
    render(<PropertyCard property={baseProperty} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/apply/abc123');
  });

  it('shows "Listed" for an ACTIVE property and "Filled" for a FILLED one', () => {
    const { rerender } = render(<PropertyCard property={baseProperty} />);
    expect(screen.getByText('Listed')).toBeInTheDocument();

    rerender(<PropertyCard property={{ ...baseProperty, status: 'FILLED' }} />);
    expect(screen.getByText('Filled')).toBeInTheDocument();
  });

  it('pluralizes bedrooms and applicants correctly', () => {
    render(<PropertyCard property={{ ...baseProperty, bedrooms: 1, applicationCount: 1 }} />);
    expect(screen.getByText(/1 bed$/)).toBeInTheDocument();
    expect(screen.getByText('1 applicant')).toBeInTheDocument();
  });

  it('pluralizes bedrooms and applicants for counts other than one', () => {
    render(<PropertyCard property={{ ...baseProperty, bedrooms: 2, applicationCount: 0 }} />);
    expect(screen.getByText(/2 beds$/)).toBeInTheDocument();
    expect(screen.getByText('0 applicants')).toBeInTheDocument();
  });
});
