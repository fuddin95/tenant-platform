import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AuthFormContainer from '../AuthFormContainer'

const mockSignInAction = jest.fn()
const mockSignUpAction = jest.fn()

jest.mock('@/lib/actions/auth', () => ({
  signInAction: (...args: readonly unknown[]) => (mockSignInAction as (...a: readonly unknown[]) => unknown)(...args),
  signUpAction: (...args: readonly unknown[]) => (mockSignUpAction as (...a: readonly unknown[]) => unknown)(...args),
}))

describe('AuthFormContainer', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Reflect.set(process.env, 'NEXT_PUBLIC_API_URL', 'https://api.example.com')
    mockSignInAction.mockResolvedValue(undefined)
    mockSignUpAction.mockResolvedValue(undefined)
  })

  afterEach(() => {
    Reflect.deleteProperty(process.env, 'NEXT_PUBLIC_API_URL')
  })

  it('defaults to the sign-in tab when initialMode is "signin"', () => {
    render(<AuthFormContainer initialMode="signin" error={null} />)
    expect(screen.getByRole('tab', { name: 'Sign in' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Welcome back.' })).toBeInTheDocument()
  })

  it('defaults to the create-account tab when initialMode is "signup", showing the name field and role picker', () => {
    render(<AuthFormContainer initialMode="signup" error={null} />)
    expect(screen.getByRole('tab', { name: 'Create account' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
    expect(screen.getByRole('radiogroup')).toBeInTheDocument()
  })

  it('does not render a name field or role picker in sign-in mode', () => {
    render(<AuthFormContainer initialMode="signin" error={null} />)
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('switches to sign-up when the tab is clicked', async () => {
    render(<AuthFormContainer initialMode="signin" error={null} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Create account' }))
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
  })

  it('switches to sign-up via the "Create one" link in sign-in mode', async () => {
    render(<AuthFormContainer initialMode="signin" error={null} />)
    await userEvent.click(screen.getByRole('button', { name: 'Create one' }))
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
  })

  it('renders the passed-in error message', () => {
    render(<AuthFormContainer initialMode="signin" error="Incorrect email or password." />)
    expect(screen.getByRole('alert')).toHaveTextContent('Incorrect email or password.')
  })

  it('renders no error banner when error is null', () => {
    render(<AuthFormContainer initialMode="signin" error={null} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('points the Google button at the backend OAuth entrypoint', () => {
    render(<AuthFormContainer initialMode="signin" error={null} />)
    const googleForm = screen.getByRole('button', { name: /sign in with google/i }).closest('form')
    expect(googleForm).toHaveAttribute('action', 'https://api.example.com/api/v1/auth/google')
    expect(googleForm).toHaveAttribute('method', 'GET')
  })

  it('defaults the role picker to Tenant in sign-up mode', () => {
    render(<AuthFormContainer initialMode="signup" error={null} />)
    expect(screen.getByRole('radio', { name: 'Tenant' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Landlord' })).not.toBeChecked()
  })

  it('selects Landlord when clicked', async () => {
    render(<AuthFormContainer initialMode="signup" error={null} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Landlord' }))
    expect(screen.getByRole('radio', { name: 'Landlord' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Tenant' })).not.toBeChecked()
  })

  it('submits the sign-in form to signInAction', async () => {
    render(<AuthFormContainer initialMode="signin" error={null} />)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('Password'), 'hunter22')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(mockSignInAction).toHaveBeenCalled()
    expect(mockSignUpAction).not.toHaveBeenCalled()
  })

  it('submits the sign-up form to signUpAction', async () => {
    render(<AuthFormContainer initialMode="signup" error={null} />)
    await userEvent.type(screen.getByLabelText('Full name'), 'Alex Wong')
    await userEvent.type(screen.getByLabelText('Email'), 'alex@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'longenoughpw')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(mockSignUpAction).toHaveBeenCalled()
    expect(mockSignInAction).not.toHaveBeenCalled()
  })
})
