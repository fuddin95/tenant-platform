jest.mock('@/lib/actions/shareLink', () => ({
  createShareLinkAction: (...args: readonly unknown[]) =>
    (mockCreateShareLinkAction as (...a: readonly unknown[]) => unknown)(...args),
}));

const mockCreateShareLinkAction = jest.fn();

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShareModalContainer } from '../ShareModalContainer';

describe('ShareModalContainer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not render the modal until the trigger is clicked', () => {
    render(<ShareModalContainer trigger={<button type="button">Share access</button>} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the modal on the recipient step when the trigger is clicked', async () => {
    render(<ShareModalContainer trigger={<button type="button">Share access</button>} />);

    await userEvent.click(screen.getByRole('button', { name: 'Share access' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Who are you sharing with?')).toBeInTheDocument();
  });

  it('disables Continue until a recipient name is entered', async () => {
    render(<ShareModalContainer trigger={<button type="button">Share access</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Share access' }));

    expect(screen.getByRole('button', { name: /Continue/ })).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Name'), 'Sam Chen');
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.com');

    expect(screen.getByRole('button', { name: /Continue/ })).not.toBeDisabled();
  });

  it('always keeps Identity selected and non-toggleable on the facts step', async () => {
    render(<ShareModalContainer trigger={<button type="button">Share access</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Share access' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Sam Chen');
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.com');
    await userEvent.click(screen.getByRole('button', { name: /Continue/ }));

    const identityCheckbox = screen.getByRole('checkbox', { name: /Identity/ });
    expect(identityCheckbox).toBeChecked();
    expect(identityCheckbox).toBeDisabled();
  });

  it('submits the wizard state to createShareLinkAction and shows the one-time link on success', async () => {
    mockCreateShareLinkAction.mockResolvedValue({ success: true, link: '/v/raw-token-abc' });

    render(<ShareModalContainer trigger={<button type="button">Share access</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Share access' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Sam Chen');
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.com');
    await userEvent.click(screen.getByRole('button', { name: /Continue/ })); // -> scope step
    await userEvent.click(screen.getByRole('button', { name: /Continue/ })); // -> confirm step

    await userEvent.click(screen.getByRole('button', { name: 'Send secure link' }));

    await waitFor(() => {
      expect(screen.getByText('Sent.')).toBeInTheDocument();
    });
    expect(screen.getByText('/v/raw-token-abc')).toBeInTheDocument();
  });

  it('surfaces a validation error from the server action without losing wizard state', async () => {
    mockCreateShareLinkAction.mockResolvedValue({ error: 'Invalid email address.' });

    render(<ShareModalContainer trigger={<button type="button">Share access</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Share access' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Sam Chen');
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: /Continue/ }));
    await userEvent.click(screen.getByRole('button', { name: /Continue/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Send secure link' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email address.');
    });
    // Still on the confirm step — nothing was thrown away.
    expect(screen.getByText('Review and send.')).toBeInTheDocument();
  });

  it('resets the wizard when reopened after closing', async () => {
    render(<ShareModalContainer trigger={<button type="button">Share access</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Share access' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Sam Chen');

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Share access' }));
    expect(screen.getByLabelText('Name')).toHaveValue('');
  });
});
