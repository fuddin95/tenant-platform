jest.mock('@/lib/api', () => {
  class ApiClientError extends Error {}
  class ApiUnauthorizedError extends ApiClientError {}
  class ApiNotFoundError extends ApiClientError {}
  return {
    fetchCurrentUser: jest.fn(),
    fetchProfile: jest.fn(),
    fetchMyApplications: jest.fn(),
    fetchGrants: jest.fn(),
    fetchShareLinks: jest.fn(),
    ApiUnauthorizedError,
    ApiNotFoundError,
  };
});

jest.mock('next/navigation', () => ({
  redirect: jest.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

// VaultDataContainer's own job is fetching + wiring props correctly — the
// dashboard's own rendering/logic is covered by views/vault's own tests.
// Stubbing it here keeps this test focused on the data layer.
jest.mock('@/views/vault/VaultDashboardView', () => ({
  VaultDashboardView: (props: Record<string, unknown>) => (
    <div data-testid="vault-dashboard">{JSON.stringify(props)}</div>
  ),
}));

import React from 'react';
import { render, screen } from '@testing-library/react';
import {
  fetchCurrentUser,
  fetchProfile,
  fetchMyApplications,
  fetchGrants,
  fetchShareLinks,
  ApiUnauthorizedError,
  ApiNotFoundError,
} from '@/lib/api';
import { redirect } from 'next/navigation';
import { VaultDataContainer } from '../VaultDataContainer';

const mockUser = jest.mocked(fetchCurrentUser);
const mockProfile = jest.mocked(fetchProfile);
const mockApplications = jest.mocked(fetchMyApplications);
const mockGrants = jest.mocked(fetchGrants);
const mockShareLinks = jest.mocked(fetchShareLinks);
const mockRedirect = jest.mocked(redirect);

const SAFE_USER = { id: 'tenant-1', email: 'alex@example.ca', name: 'Alex Wong', role: 'TENANT' as const };

// Shape of the JSON.stringify'd props the mocked VaultDashboardView above
// renders — just enough to assert on, not the real (much larger) props type.
type StubbedDashboardPayload = {
  readonly profile: unknown;
  readonly user: { readonly email: string };
  readonly applicationData: ReadonlyArray<{
    readonly grants: ReadonlyArray<{ readonly id: string }>;
  }>;
};

function readDashboardPayload(): StubbedDashboardPayload {
  return JSON.parse(screen.getByTestId('vault-dashboard').textContent ?? '{}') as StubbedDashboardPayload;
}

describe('VaultDataContainer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApplications.mockResolvedValue([]);
    mockGrants.mockResolvedValue([]);
    mockShareLinks.mockResolvedValue([]);
  });

  it('redirects to sign-in when the user is unauthenticated', async () => {
    mockUser.mockRejectedValue(new ApiUnauthorizedError('unauthorized'));

    await expect(VaultDataContainer()).rejects.toThrow('REDIRECT:/auth/signin');
    expect(mockRedirect).toHaveBeenCalledWith('/auth/signin');
  });

  it('passes a null profile through when the tenant has none yet (404)', async () => {
    mockUser.mockResolvedValue(SAFE_USER);
    mockProfile.mockRejectedValue(new ApiNotFoundError('not found'));

    const jsx = await VaultDataContainer();
    render(jsx);

    const payload = readDashboardPayload();
    expect(payload.profile).toBeNull();
    expect(payload.user.email).toBe('alex@example.ca');
  });

  it('joins grants onto their owning application by applicationId', async () => {
    mockUser.mockResolvedValue(SAFE_USER);
    mockProfile.mockResolvedValue({
      id: 'profile-1',
      tenantId: 'tenant-1',
      completionPercent: 40,
      createdAt: '2026-04-20T09:00:00.000Z',
      updatedAt: '2026-04-20T09:00:00.000Z',
      documents: [],
      references: [],
    });
    mockApplications.mockResolvedValue([
      { id: 'app-1', propertyAddress: '88 Bathurst St', landlordName: 'Maya Patel', submittedAt: '2026-04-01T00:00:00.000Z', grantStatus: 'ACTIVE' },
    ]);
    mockGrants.mockResolvedValue([
      {
        id: 'grant-1',
        applicationId: 'app-1',
        landlordName: 'Maya Patel',
        propertyAddress: '88 Bathurst St',
        grantedAt: '2026-04-01T00:00:00.000Z',
        expiresAt: '2026-05-01T00:00:00.000Z',
        allowedDocs: ['GOVERNMENT_ID'],
        status: 'ACTIVE',
      },
    ]);

    const jsx = await VaultDataContainer();
    render(jsx);

    const payload = readDashboardPayload();
    expect(payload.applicationData).toHaveLength(1);
    expect(payload.applicationData[0]?.grants).toHaveLength(1);
    expect(payload.applicationData[0]?.grants[0]?.id).toBe('grant-1');
  });

  it('re-throws unexpected errors instead of swallowing them', async () => {
    mockUser.mockResolvedValue(SAFE_USER);
    mockProfile.mockRejectedValue(new Error('database is on fire'));

    await expect(VaultDataContainer()).rejects.toThrow('database is on fire');
  });
});
