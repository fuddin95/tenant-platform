import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SelectRoleFormContainer from '../SelectRoleFormContainer'

const mockSelectRole = jest.fn()

jest.mock('@/lib/actions/selectRole', () => ({
  selectRole: (...args: readonly unknown[]) => (mockSelectRole as (...a: readonly unknown[]) => unknown)(...args),
}))

describe('SelectRoleFormContainer', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSelectRole.mockResolvedValue(undefined)
  })

  it('renders a Tenant and a Landlord option', () => {
    render(<SelectRoleFormContainer />)
    expect(screen.getByRole('button', { name: /I'm a Tenant/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /I'm a Landlord/ })).toBeInTheDocument()
  })

  it('calls selectRole("TENANT") when the Tenant card is clicked', async () => {
    render(<SelectRoleFormContainer />)
    await userEvent.click(screen.getByRole('button', { name: /I'm a Tenant/ }))
    expect(mockSelectRole).toHaveBeenCalledWith('TENANT')
  })

  it('calls selectRole("LANDLORD") when the Landlord card is clicked', async () => {
    render(<SelectRoleFormContainer />)
    await userEvent.click(screen.getByRole('button', { name: /I'm a Landlord/ }))
    expect(mockSelectRole).toHaveBeenCalledWith('LANDLORD')
  })

  it('disables both options while a selection is in flight', async () => {
    mockSelectRole.mockImplementation(() => new Promise<never>(() => undefined))
    render(<SelectRoleFormContainer />)
    await userEvent.click(screen.getByRole('button', { name: /I'm a Tenant/ }))
    expect(screen.getByRole('button', { name: /Setting up/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /I'm a Landlord/ })).toBeDisabled()
  })
})
