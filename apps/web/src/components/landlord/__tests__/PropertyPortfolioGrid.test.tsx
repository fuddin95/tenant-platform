import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PropertyPortfolioGrid from '../PropertyPortfolioGrid';
import type { PropertyWithCount } from '@/types/codecs';

const makeProperty = (overrides: Partial<PropertyWithCount>): PropertyWithCount => ({
  id: overrides.id ?? 'prop-1',
  landlordId: 'landlord-1',
  address: '318 King St W',
  unitNumber: null,
  city: 'Toronto',
  rent: 2950,
  bedrooms: 2,
  applySlug: overrides.id ?? 'abc123',
  status: 'ACTIVE',
  requiredDocs: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  applicationCount: 0,
  ...overrides,
});

describe('PropertyPortfolioGrid', () => {
  it('shows an empty state with a call to action when there are no properties', () => {
    render(<PropertyPortfolioGrid properties={[]} />);

    expect(screen.getByText('No properties yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /list a property/i })).toHaveAttribute(
      'href',
      '/properties/new',
    );
  });

  it('renders every property when no filter is applied', () => {
    const properties = [
      makeProperty({ id: 'p1', address: 'Active One', status: 'ACTIVE' }),
      makeProperty({ id: 'p2', address: 'Filled One', status: 'FILLED' }),
      makeProperty({ id: 'p3', address: 'Inactive One', status: 'INACTIVE' }),
    ];
    render(<PropertyPortfolioGrid properties={properties} />);

    expect(screen.getByText('Active One')).toBeInTheDocument();
    expect(screen.getByText('Filled One')).toBeInTheDocument();
    expect(screen.getByText('Inactive One')).toBeInTheDocument();
  });

  it('filters the grid down to the selected status when a filter pill is clicked', async () => {
    const user = userEvent.setup();
    const properties = [
      makeProperty({ id: 'p1', address: 'Active One', status: 'ACTIVE' }),
      makeProperty({ id: 'p2', address: 'Filled One', status: 'FILLED' }),
    ];
    render(<PropertyPortfolioGrid properties={properties} />);

    await user.click(screen.getByRole('button', { name: /^Filled/ }));

    expect(screen.queryByText('Active One')).not.toBeInTheDocument();
    expect(screen.getByText('Filled One')).toBeInTheDocument();
  });

  it('shows a "no matches" message when a filter excludes every property', async () => {
    const user = userEvent.setup();
    const properties = [makeProperty({ id: 'p1', address: 'Active One', status: 'ACTIVE' })];
    render(<PropertyPortfolioGrid properties={properties} />);

    await user.click(screen.getByRole('button', { name: /^Filled/ }));

    expect(screen.getByText('No properties match this filter.')).toBeInTheDocument();
  });

  it('always renders a trailing "add property" tile alongside real properties', () => {
    const properties = [makeProperty({ id: 'p1', address: 'Active One' })];
    render(<PropertyPortfolioGrid properties={properties} />);

    expect(screen.getByText('List a new property')).toBeInTheDocument();
  });
});
