jest.mock('@/lib/actions/shareLink', () => ({
  revokeShareLinkAction: (...args: readonly unknown[]) =>
    (mockRevokeShareLinkAction as (...a: readonly unknown[]) => unknown)(...args),
}));

import type { RevokeShareLinkState } from '@/lib/actions/shareLink';

// jest.fn's second generic (call-argument tuple) must extend a mutable array
// per @types/jest — a readonly tuple silently fails that constraint and
// jest.fn falls back to `any`.
// eslint-disable-next-line functional/prefer-readonly-type
const mockRevokeShareLinkAction = jest.fn<Promise<RevokeShareLinkState>, [RevokeShareLinkState, FormData]>();

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RevokeShareLinkContainer } from '../RevokeShareLinkContainer';

describe('RevokeShareLinkContainer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders a real Revoke button', () => {
    render(<RevokeShareLinkContainer shareLinkId="link-1" />);

    expect(screen.getByRole('button', { name: /Revoke/ })).toBeInTheDocument();
  });

  // Constitution Rule 4: revocation must be backend-enforced, never UI-only.
  it('calls the real server action with the share link id when clicked', async () => {
    mockRevokeShareLinkAction.mockResolvedValue({ success: true });

    render(<RevokeShareLinkContainer shareLinkId="link-42" />);
    await userEvent.click(screen.getByRole('button', { name: /Revoke/ }));

    await waitFor(() => {
      expect(mockRevokeShareLinkAction).toHaveBeenCalled();
    });
    const formData = mockRevokeShareLinkAction.mock.calls[0]?.[1];
    expect(formData?.get('id')).toBe('link-42');
  });

  it('shows a safe error message when revocation fails', async () => {
    mockRevokeShareLinkAction.mockResolvedValue({ error: 'Access denied.' });

    render(<RevokeShareLinkContainer shareLinkId="someone-elses-link" />);
    await userEvent.click(screen.getByRole('button', { name: /Revoke/ }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Access denied.');
    });
  });
});
