import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignOutButton from '../SignOutButton';

/**
 * This suite exists mainly to prove the jest.config.js React mapping works.
 *
 * SignOutButton binds a server action with `<form action={fn}>`. Before tests
 * resolved Next's bundled React canary, that prop was rejected outright —
 * React 18.3.1 logged `Invalid value for prop 'action' on <form> tag` and
 * coerced the function to a string, so submitting could never have invoked it
 * and a test like this could not have been written.
 */
describe('SignOutButton', () => {
  it('renders a submit button', () => {
    render(<SignOutButton action={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('invokes the bound server action on submit', async () => {
    const action = jest.fn().mockResolvedValue(undefined);
    render(<SignOutButton action={action} />);

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(action).toHaveBeenCalledTimes(1);
  });
});
