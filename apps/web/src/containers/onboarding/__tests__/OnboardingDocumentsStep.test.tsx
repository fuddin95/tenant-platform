import React from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import OnboardingDocumentsStep from '../OnboardingDocumentsStep'

const mockRequestUploadAction = jest.fn()

jest.mock('@/lib/actions/document', () => ({
  requestUploadAction: (...args: readonly unknown[]) =>
    (mockRequestUploadAction as (...a: readonly unknown[]) => unknown)(...args),
}))

const noop = () => undefined

describe('OnboardingDocumentsStep', () => {
  // eslint-disable-next-line functional/no-let
  let fetchSpy: jest.SpyInstance

  beforeAll(() => {
    // eslint-disable-next-line functional/immutable-data
    Object.defineProperty(globalThis, 'fetch', { value: jest.fn(), writable: true, configurable: true })
  })

  beforeEach(() => {
    jest.clearAllMocks()
    fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true } as Response)
  })

  afterEach(() => {
    fetchSpy.mockRestore()
  })

  it('shows the empty state when there are no documents yet', () => {
    render(<OnboardingDocumentsStep documents={[]} onDocumentAdded={noop} onBack={noop} onContinue={noop} />)
    expect(screen.getByText('No documents uploaded yet.')).toBeInTheDocument()
  })

  it('lists already-uploaded documents without any "Verified" claim', () => {
    render(
      <OnboardingDocumentsStep
        documents={[
          {
            id: 'doc-1',
            profileId: 'p-1',
            type: 'PROOF_OF_INCOME',
            fileName: 'paystub.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 1000,
            replacedAt: null,
            uploadedAt: '2026-01-01T00:00:00.000Z',
          },
        ]}
        onDocumentAdded={noop}
        onBack={noop}
        onContinue={noop}
      />,
    )
    const list = screen.getByRole('list')
    expect(within(list).getByText('Proof of Income')).toBeInTheDocument()
    expect(within(list).getByText(/paystub\.pdf/)).toBeInTheDocument()
    expect(screen.queryByText(/verified/i)).not.toBeInTheDocument()
  })

  it('shows an error and does not add a document when no file is chosen', async () => {
    render(<OnboardingDocumentsStep documents={[]} onDocumentAdded={noop} onBack={noop} onContinue={noop} />)
    await userEvent.click(screen.getByRole('button', { name: /upload document/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a file first.')
    expect(mockRequestUploadAction).not.toHaveBeenCalled()
  })

  it('shows the server action error when requestUploadAction fails', async () => {
    mockRequestUploadAction.mockResolvedValue({ error: 'File exceeds 10 MB limit.' })
    const onDocumentAdded = jest.fn()
    render(
      <OnboardingDocumentsStep documents={[]} onDocumentAdded={onDocumentAdded} onBack={noop} onContinue={noop} />,
    )
    const file = new File(['x'], 'id.pdf', { type: 'application/pdf' })
    await userEvent.upload(screen.getByLabelText('File'), file)
    await userEvent.click(screen.getByRole('button', { name: /upload document/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('File exceeds 10 MB limit.')
    expect(onDocumentAdded).not.toHaveBeenCalled()
  })

  it('calls onDocumentAdded and clears the error after a successful upload', async () => {
    mockRequestUploadAction.mockResolvedValue({ uploadUrl: 'https://s3.example.com/presigned', documentId: 'doc-new' })
    const onDocumentAdded = jest.fn()
    render(
      <OnboardingDocumentsStep documents={[]} onDocumentAdded={onDocumentAdded} onBack={noop} onContinue={noop} />,
    )
    const file = new File(['x'], 'id.pdf', { type: 'application/pdf' })
    await userEvent.upload(screen.getByLabelText('File'), file)
    await userEvent.click(screen.getByRole('button', { name: /upload document/i }))

    await waitFor(() => {
      expect(onDocumentAdded).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'doc-new', fileName: 'id.pdf', type: 'GOVERNMENT_ID' }),
      )
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('calls onBack and onContinue from the nav buttons', async () => {
    const onBack = jest.fn()
    const onContinue = jest.fn()
    render(<OnboardingDocumentsStep documents={[]} onDocumentAdded={noop} onBack={onBack} onContinue={onContinue} />)
    await userEvent.click(screen.getByRole('button', { name: /back/i }))
    await userEvent.click(screen.getByRole('button', { name: /continue/i }))
    expect(onBack).toHaveBeenCalled()
    expect(onContinue).toHaveBeenCalled()
  })
})
