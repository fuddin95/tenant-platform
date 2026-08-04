import React from 'react';
import { render, screen } from '@testing-library/react';
import { ActiveSharesView } from '../ActiveSharesView';
import type { ShareLinkSummary } from '@/types/codecs';

// ActiveSharesView's own job is composition (which shares get a revoke
// control, how active/history are split) — the containers it delegates to
// are tested on their own (containers/sharing/__tests__). Stubbing them here
// keeps this a focused unit test of that composition.
jest.mock('@/containers/sharing/ShareModalContainer', () => ({
  ShareModalContainer: ({ trigger }: { readonly trigger: React.ReactNode }) => <>{trigger}</>,
}));

jest.mock('@/containers/sharing/RevokeShareLinkContainer', () => ({
  RevokeShareLinkContainer: ({ shareLinkId }: { readonly shareLinkId: string }) => (
    <button type="button" data-testid={`revoke-${shareLinkId}`}>
      Revoke
    </button>
  ),
}));

function makeShare(overrides: Partial<ShareLinkSummary> = {}): ShareLinkSummary {
  return {
    id: 'share-1',
    recipientEmail: 'sam@example.com',
    recipientName: 'Sam Chen',
    relation: 'Landlord',
    allowedFacts: ['IDENTITY', 'INCOME'],
    expiresAt: '2026-05-01T00:00:00.000Z',
    viewedAt: null,
    revokedAt: null,
    createdAt: '2026-04-24T00:00:00.000Z',
    status: 'ACTIVE',
    ...overrides,
  };
}

describe('ActiveSharesView', () => {
  it('shows an empty-state call to action when there are no shares', () => {
    render(<ActiveSharesView shareLinks={[]} />);

    expect(screen.getByText('Share with a landlord')).toBeInTheDocument();
  });

  it('renders an active share with a real, wired revoke control', () => {
    render(<ActiveSharesView shareLinks={[makeShare()]} />);

    expect(screen.getByText('Sam Chen')).toBeInTheDocument();
    expect(screen.getByText('Live')).toBeInTheDocument();
    expect(screen.getByTestId('revoke-share-1')).toBeInTheDocument();
  });

  it('renders a revoked share in history, with no revoke control', () => {
    render(<ActiveSharesView shareLinks={[makeShare({ id: 'share-2', status: 'REVOKED' })]} />);

    expect(screen.getByText('History')).toBeInTheDocument();
    expect(screen.getByText('Revoked')).toBeInTheDocument();
    expect(screen.queryByTestId('revoke-share-2')).not.toBeInTheDocument();
  });

  it('renders an expired share in history, with no revoke control', () => {
    render(<ActiveSharesView shareLinks={[makeShare({ id: 'share-3', status: 'EXPIRED' })]} />);

    expect(screen.getByText('Expired')).toBeInTheDocument();
    expect(screen.queryByTestId('revoke-share-3')).not.toBeInTheDocument();
  });

  it('splits active and history shares into separate groups', () => {
    render(
      <ActiveSharesView
        shareLinks={[makeShare({ id: 'active-1' }), makeShare({ id: 'past-1', status: 'EXPIRED' })]}
      />
    );

    expect(screen.getByTestId('revoke-active-1')).toBeInTheDocument();
    expect(screen.getByText('History')).toBeInTheDocument();
  });
});
