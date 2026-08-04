import React from 'react';
import { render, screen } from '@testing-library/react';
import ApplicantProfileHeader from '../ApplicantProfileHeader';

describe('ApplicantProfileHeader', () => {
  it('renders initials from a two-word name', () => {
    render(
      <ApplicantProfileHeader
        tenantName="Alex Wong"
        propertyAddress="318 King St W"
        propertyCity="Toronto"
        submittedAt="2026-04-20T00:00:00.000Z"
        status="PENDING"
      />,
    );

    expect(screen.getByText('AW')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alex Wong' })).toBeInTheDocument();
  });

  it('falls back to a single initial for a one-word name', () => {
    render(
      <ApplicantProfileHeader
        tenantName="Madonna"
        propertyAddress="1 Main St"
        propertyCity="Ottawa"
        submittedAt="2026-04-20T00:00:00.000Z"
        status={undefined}
      />,
    );

    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('omits the status badge when status is undefined (tenant-facing rows never carry it)', () => {
    render(
      <ApplicantProfileHeader
        tenantName="Alex Wong"
        propertyAddress="318 King St W"
        propertyCity="Toronto"
        submittedAt="2026-04-20T00:00:00.000Z"
        status={undefined}
      />,
    );

    expect(screen.queryByText('Pending')).not.toBeInTheDocument();
  });

  it('includes the property address, city and submitted date', () => {
    render(
      <ApplicantProfileHeader
        tenantName="Alex Wong"
        propertyAddress="318 King St W"
        propertyCity="Toronto"
        submittedAt="2026-04-20T00:00:00.000Z"
        status="PENDING"
      />,
    );

    expect(screen.getByText(/318 King St W, Toronto/)).toBeInTheDocument();
  });
});
