import React from 'react';
import { render, screen } from '@testing-library/react';
import { TimelineItem } from '../TimelineItem';

describe('TimelineItem', () => {
  it('renders with all provided props', () => {
    render(
      <TimelineItem
        date="Today · 10:42"
        title="Government ID uploaded."
        sub="passport.pdf"
        kind="user"
      />
    );

    expect(screen.getByText(/Today · 10:42/)).toBeInTheDocument();
    expect(screen.getByText(/Government ID uploaded/)).toBeInTheDocument();
    expect(screen.getByText(/passport\.pdf/)).toBeInTheDocument();
  });

  it('shows "Document" badge when kind is "user"', () => {
    render(
      <TimelineItem
        date="Today · 10:42"
        title="Government ID uploaded."
        sub="passport.pdf"
        kind="user"
      />
    );

    expect(screen.getByText('Document')).toBeInTheDocument();
  });

  it('shows "System" badge when kind is "system"', () => {
    render(
      <TimelineItem
        date="Apr 22 · 18:14"
        title="Reference confirmed."
        sub="Marina Lopez replied to verification email."
        kind="system"
      />
    );

    expect(screen.getByText('System')).toBeInTheDocument();
  });

  it('displays multiple user-type events correctly', () => {
    render(
      <TimelineItem
        date="Today · 10:40"
        title="Income source linked."
        sub="TD Direct Deposit · last 3 months · via Plaid."
        kind="user"
      />
    );

    expect(screen.getByText(/Income source linked/)).toBeInTheDocument();
    expect(screen.getByText('Document')).toBeInTheDocument();
  });

  it('displays multiple system-type events correctly', () => {
    render(
      <TimelineItem
        date="Apr 20 · 17:55"
        title="Vault created."
        sub="Account: alex@example.ca"
        kind="system"
      />
    );

    expect(screen.getByText(/Vault created/)).toBeInTheDocument();
    expect(screen.getByText('System')).toBeInTheDocument();
  });
});
