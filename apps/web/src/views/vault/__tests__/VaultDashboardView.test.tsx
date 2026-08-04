// VaultDashboardView's own real logic is the derived stats (document count,
// active-share count + "expiring soon" delta, completion percent) — its
// children are otherwise pure composition. Stubbing the heavy children (each
// with their own server-action dependencies, covered by their own tests)
// keeps this test focused on that logic.
jest.mock('@/components/tenant/DocumentUploadButton', () => ({
  __esModule: true,
  default: () => <button type="button">Upload Document</button>,
}));
jest.mock('@/components/tenant/GrantManager', () => ({
  __esModule: true,
  default: () => <div data-testid="grant-manager" />,
}));
jest.mock('@/components/tenant/ProfileForm', () => ({
  __esModule: true,
  default: () => <div data-testid="profile-form" />,
}));
jest.mock('@/containers/vault/DocumentsContainer', () => ({
  DocumentsContainer: () => <div data-testid="documents-container" />,
}));
jest.mock('@/views/vault/ActiveSharesView', () => ({
  ActiveSharesView: () => <div data-testid="active-shares-view" />,
}));
jest.mock('@/containers/sharing/ShareModalContainer', () => ({
  ShareModalContainer: ({ trigger }: { readonly trigger: React.ReactNode }) => <>{trigger}</>,
}));

import React from 'react';
import { render, screen } from '@testing-library/react';
import { VaultDashboardView } from '../VaultDashboardView';
import type { SafeUser, Profile, ShareLinkSummary } from '@/types/codecs';

const USER: SafeUser = { id: 'tenant-1', email: 'alex@example.ca', name: 'Alex Wong', role: 'TENANT' };

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'profile-1',
    tenantId: 'tenant-1',
    completionPercent: 60,
    createdAt: '2026-04-20T09:00:00.000Z',
    updatedAt: '2026-04-20T09:00:00.000Z',
    documents: [],
    references: [],
    ...overrides,
  };
}

function makeShare(overrides: Partial<ShareLinkSummary> = {}): ShareLinkSummary {
  return {
    id: 'share-1',
    recipientEmail: 'sam@example.com',
    recipientName: 'Sam Chen',
    relation: 'Landlord',
    allowedFacts: ['IDENTITY'],
    expiresAt: '2099-01-01T00:00:00.000Z',
    viewedAt: null,
    revokedAt: null,
    createdAt: '2026-04-24T00:00:00.000Z',
    status: 'ACTIVE',
    ...overrides,
  };
}

describe('VaultDashboardView', () => {
  it('greets the tenant by their real name', () => {
    render(
      <VaultDashboardView
        user={USER}
        profile={makeProfile()}
        shareLinks={[]}
        applicationData={[]}
        uploadedDocTypes={[]}
      />
    );

    expect(screen.getByText(/Welcome to your vault, Alex Wong/)).toBeInTheDocument();
  });

  it('shows the real document count and completion percent, with no profile falling back to zero', () => {
    render(
      <VaultDashboardView
        user={USER}
        profile={null}
        shareLinks={[]}
        applicationData={[]}
        uploadedDocTypes={[]}
      />
    );

    expect(screen.getByText('Documents uploaded')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('counts active shares and flags ones expiring within 24 hours', () => {
    const now = Date.now();
    render(
      <VaultDashboardView
        user={USER}
        profile={makeProfile()}
        shareLinks={[
          makeShare({ id: 's1', expiresAt: new Date(now + 3 * 3_600_000).toISOString() }), // expiring soon
          makeShare({ id: 's2', expiresAt: new Date(now + 10 * 24 * 3_600_000).toISOString() }), // not soon
        ]}
        applicationData={[]}
        uploadedDocTypes={[]}
      />
    );

    expect(screen.getByText('Active shares')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1 expiring within 24h')).toBeInTheDocument();
  });

  it('never renders a "Verified facts" stat or an identity-verification claim', () => {
    render(
      <VaultDashboardView
        user={USER}
        profile={makeProfile()}
        shareLinks={[]}
        applicationData={[]}
        uploadedDocTypes={[]}
      />
    );

    expect(screen.queryByText(/Verified facts/)).not.toBeInTheDocument();
    expect(screen.queryByText(/You're verified/)).not.toBeInTheDocument();
  });
});
