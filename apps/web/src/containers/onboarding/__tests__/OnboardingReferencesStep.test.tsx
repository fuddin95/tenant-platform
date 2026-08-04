import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import OnboardingReferencesStep from '../OnboardingReferencesStep'

const mockAddReferenceAction = jest.fn()

jest.mock('@/lib/actions/reference', () => ({
  addReferenceAction: (...args: readonly unknown[]) =>
    (mockAddReferenceAction as (...a: readonly unknown[]) => unknown)(...args),
}))

const noop = () => undefined

describe('OnboardingReferencesStep', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('shows the empty state when there are no references yet', () => {
    render(<OnboardingReferencesStep references={[]} onReferenceAdded={noop} onBack={noop} onContinue={noop} />)
    expect(screen.getByText('No references added yet.')).toBeInTheDocument()
  })

  it('lists already-added references', () => {
    render(
      <OnboardingReferencesStep
        references={[
          {
            id: 'ref-1',
            profileId: 'p-1',
            name: 'Jamie Lee',
            relationship: 'Previous landlord',
            email: 'jamie@example.com',
            phone: null,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ]}
        onReferenceAdded={noop}
        onBack={noop}
        onContinue={noop}
      />,
    )
    expect(screen.getByText('Jamie Lee')).toBeInTheDocument()
    expect(screen.getByText(/Previous landlord/)).toBeInTheDocument()
  })

  it('shows the server action error on failure', async () => {
    mockAddReferenceAction.mockResolvedValue({ error: 'Name is required' })
    render(<OnboardingReferencesStep references={[]} onReferenceAdded={noop} onBack={noop} onContinue={noop} />)

    await userEvent.type(screen.getByLabelText('Name'), 'Jamie Lee')
    await userEvent.type(screen.getByLabelText('Relationship'), 'Employer')
    await userEvent.click(screen.getByRole('button', { name: /add reference/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Name is required')
  })

  it('calls onReferenceAdded with the submitted fields on success', async () => {
    mockAddReferenceAction.mockResolvedValue({ success: true })
    const onReferenceAdded = jest.fn()
    render(
      <OnboardingReferencesStep references={[]} onReferenceAdded={onReferenceAdded} onBack={noop} onContinue={noop} />,
    )

    await userEvent.type(screen.getByLabelText('Name'), 'Jamie Lee')
    await userEvent.type(screen.getByLabelText('Relationship'), 'Employer')
    await userEvent.click(screen.getByRole('button', { name: /add reference/i }))

    await waitFor(() => {
      expect(onReferenceAdded).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Jamie Lee', relationship: 'Employer' }),
      )
    })
  })

  it('calls onBack and onContinue from the nav buttons', async () => {
    const onBack = jest.fn()
    const onContinue = jest.fn()
    render(<OnboardingReferencesStep references={[]} onReferenceAdded={noop} onBack={onBack} onContinue={onContinue} />)
    await userEvent.click(screen.getByRole('button', { name: /back/i }))
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(onBack).toHaveBeenCalled()
    expect(onContinue).toHaveBeenCalled()
  })
})
