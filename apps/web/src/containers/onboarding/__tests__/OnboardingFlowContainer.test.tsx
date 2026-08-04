import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import OnboardingFlowContainer from '../OnboardingFlowContainer'

const user = { name: 'Alex Wong', email: 'alex@example.com' }

describe('OnboardingFlowContainer', () => {
  it('starts on step 1 (Your details) with the rail showing it active', () => {
    render(<OnboardingFlowContainer user={user} initialDocuments={[]} initialReferences={[]} />)
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: `Welcome, ${user.name}.` })).toBeInTheDocument()
  })

  it('shows the signed-up name and email as plain facts, not an editable form', () => {
    render(<OnboardingFlowContainer user={user} initialDocuments={[]} initialReferences={[]} />)
    expect(screen.getByText(user.name)).toBeInTheDocument()
    expect(screen.getByText(user.email)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('advances from details to the documents step on Continue', async () => {
    render(<OnboardingFlowContainer user={user} initialDocuments={[]} initialReferences={[]} />)
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Add what you have.' })).toBeInTheDocument()
  })

  it('goes back from documents to details', async () => {
    render(<OnboardingFlowContainer user={user} initialDocuments={[]} initialReferences={[]} />)
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    await userEvent.click(screen.getByRole('button', { name: /back/i }))
    expect(screen.getByText('Step 1 of 4')).toBeInTheDocument()
  })

  it('walks through all 4 steps to the final "vault is ready" screen', async () => {
    render(<OnboardingFlowContainer user={user} initialDocuments={[]} initialReferences={[]} />)
    await userEvent.click(screen.getByRole('button', { name: /continue/i })) // details -> documents
    await userEvent.click(screen.getByRole('button', { name: /continue/i })) // documents -> references
    await userEvent.click(screen.getByRole('button', { name: /continue/i })) // references -> complete
    expect(screen.getByRole('heading', { name: 'Your vault is ready.' })).toBeInTheDocument()
    expect(screen.getByText('0 uploaded')).toBeInTheDocument()
    expect(screen.getByText('0 added')).toBeInTheDocument()
  })

  it('seeds the documents/references steps from initialDocuments/initialReferences (resuming progress)', async () => {
    const documents = [
      {
        id: 'doc-1',
        profileId: 'p-1',
        type: 'GOVERNMENT_ID' as const,
        fileName: 'passport.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
        replacedAt: null,
        uploadedAt: '2026-01-01T00:00:00.000Z',
      },
    ]
    const references = [
      {
        id: 'ref-1',
        profileId: 'p-1',
        name: 'Jamie Lee',
        relationship: 'Previous landlord',
        email: null,
        phone: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]

    render(<OnboardingFlowContainer user={user} initialDocuments={documents} initialReferences={references} />)
    await userEvent.click(screen.getByRole('button', { name: /continue/i })) // -> documents
    expect(screen.getByText('passport.pdf', { exact: false })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /continue/i })) // -> references
    expect(screen.getByText('Jamie Lee')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /continue/i })) // -> complete
    expect(screen.getByText('1 uploaded')).toBeInTheDocument()
    expect(screen.getByText('1 added')).toBeInTheDocument()
  })
})
