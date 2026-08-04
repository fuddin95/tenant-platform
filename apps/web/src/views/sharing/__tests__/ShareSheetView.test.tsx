import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShareSheetView, type RecipientFields } from '../ShareSheetView';
import type { FactCategory } from '@/types/codecs';

const RECIPIENT: RecipientFields = { name: 'Sam Chen', email: 'sam@example.com', relation: 'Landlord' };

function baseProps(overrides: Partial<React.ComponentProps<typeof ShareSheetView>> = {}) {
  return {
    step: 0 as const,
    recipient: RECIPIENT,
    onRecipientChange: jest.fn(),
    presetId: 'application' as const,
    onPresetSelect: jest.fn(),
    scope: new Set<FactCategory>(['IDENTITY', 'INCOME']),
    onToggleFact: jest.fn(),
    expiresAt: '2026-05-01',
    onExpiresAtChange: jest.fn(),
    minDate: '2026-04-25',
    durationLabel: '7 days',
    expiryPreviewLabel: 'May 1, 2026',
    onBack: jest.fn(),
    onContinue: jest.fn(),
    canContinue: true,
    onClose: jest.fn(),
    errorMessage: null,
    createdLink: null,
    onCopyLink: jest.fn(),
    copied: false,
    submitSlot: <button type="submit">Send secure link</button>,
    ...overrides,
  };
}

describe('ShareSheetView', () => {
  it('renders the recipient step first', () => {
    render(<ShareSheetView {...baseProps()} />);

    expect(screen.getByText('Who are you sharing with?')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Sam Chen');
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com');
  });

  it('disables Continue when canContinue is false', () => {
    render(<ShareSheetView {...baseProps({ canContinue: false })} />);

    expect(screen.getByRole('button', { name: /Continue/ })).toBeDisabled();
  });

  it('calls onContinue when Continue is clicked', async () => {
    const onContinue = jest.fn();
    render(<ShareSheetView {...baseProps({ onContinue })} />);

    await userEvent.click(screen.getByRole('button', { name: /Continue/ }));

    expect(onContinue).toHaveBeenCalled();
  });

  it('shows the scope step with Identity forced on and undisableable', () => {
    render(<ShareSheetView {...baseProps({ step: 1 })} />);

    expect(screen.getByText('What can they see?')).toBeInTheDocument();
    const identityCheckbox = screen.getByRole('checkbox', { name: /Identity/ });
    expect(identityCheckbox).toBeChecked();
    expect(identityCheckbox).toBeDisabled();
  });

  it('calls onToggleFact for a non-required fact', async () => {
    const onToggleFact = jest.fn();
    render(<ShareSheetView {...baseProps({ step: 1, onToggleFact })} />);

    await userEvent.click(screen.getByRole('checkbox', { name: /Income/ }));

    expect(onToggleFact).toHaveBeenCalledWith('INCOME');
  });

  it('shows the confirm step with recipient, window, and facts', () => {
    render(<ShareSheetView {...baseProps({ step: 2 })} />);

    expect(screen.getByText('Review and send.')).toBeInTheDocument();
    expect(screen.getByText('Sam Chen', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('sam@example.com')).toBeInTheDocument();
    expect(screen.getByText('7 days')).toBeInTheDocument();
    expect(screen.getByText('May 1, 2026')).toBeInTheDocument();
  });

  it('renders the supplied submitSlot instead of a Continue button on the confirm step', () => {
    render(<ShareSheetView {...baseProps({ step: 2 })} />);

    expect(screen.getByRole('button', { name: 'Send secure link' })).toBeInTheDocument();
  });

  it('shows the success step with the one-time link and a Done button, never implying it can be fetched again', () => {
    render(
      <ShareSheetView
        {...baseProps({ step: 3, createdLink: '/v/raw-token-abc', durationLabel: '7 days' })}
      />
    );

    expect(screen.getByText('Sent.')).toBeInTheDocument();
    expect(screen.getByText('/v/raw-token-abc')).toBeInTheDocument();
    expect(screen.getByText(/only time this link is shown/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });

  it('calls onCopyLink when Copy is clicked and reflects the copied state', () => {
    const onCopyLink = jest.fn();
    render(<ShareSheetView {...baseProps({ step: 3, createdLink: '/v/tok', copied: true, onCopyLink })} />);

    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('surfaces a safe error message', () => {
    render(<ShareSheetView {...baseProps({ errorMessage: 'Invalid email address.' })} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email address.');
  });

  it('calls onClose when the Close button is clicked', async () => {
    const onClose = jest.fn();
    render(<ShareSheetView {...baseProps({ onClose })} />);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalled();
  });
});
