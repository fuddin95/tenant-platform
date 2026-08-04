'use client';

import { useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { requestUploadAction } from '@/lib/actions/document';
import type { ProfileDocument } from '@/types/codecs';
import type { DocumentType } from '@rental-trust/types';

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  GOVERNMENT_ID: 'Government ID',
  PROOF_OF_INCOME: 'Proof of Income',
  PAY_STUB: 'Pay Stub',
  EMPLOYMENT_LETTER: 'Employment Letter',
  REFERENCE_CONTACT: 'Reference Contact',
  CREDIT_REPORT: 'Credit Report',
};

const DOCUMENT_TYPES = Object.keys(DOCUMENT_TYPE_LABELS) as readonly DocumentType[];

// The three MIME types requestUploadAction's Zod schema actually accepts
// (apps/web/src/lib/actions/document.ts) — narrower than what a native
// file picker allows by default, so the accept list is scoped to match
// rather than letting a user pick a file that will fail validation later.
const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;

const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });

export type OnboardingDocumentsStepProps = {
  readonly documents: readonly ProfileDocument[];
  readonly onDocumentAdded: (doc: ProfileDocument) => void;
  readonly onBack: () => void;
  readonly onContinue: () => void;
};

/**
 * Step 2 of 4. Uploads go through the same server action DocumentUploadButton
 * uses (requestUploadAction → pre-signed S3 PUT — Constitution Rule 2: the
 * raw storageKey never reaches this component). No document here is ever
 * shown as "Verified" — the platform has no verifier, so a document is
 * either uploaded or it is not (Constitution Rule 5).
 */
export default function OnboardingDocumentsStep({
  documents,
  onDocumentAdded,
  onBack,
  onContinue,
}: OnboardingDocumentsStepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedType, setSelectedType] = useState<DocumentType>('GOVERNMENT_ID');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    setError(null);
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError('Choose a file first.');
      return;
    }

    setIsUploading(true);
    try {
      const result = await requestUploadAction({
        type: selectedType,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });

      if ('error' in result) {
        setError(result.error);
        return;
      }

      const uploadResponse = await fetch(result.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      if (!uploadResponse.ok) {
        setError('Upload to storage failed. Please try again.');
        return;
      }

      onDocumentAdded({
        id: result.documentId,
        profileId: '',
        type: selectedType,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        replacedAt: null,
        uploadedAt: new Date().toISOString(),
      });

      if (fileInputRef.current) {
        // eslint-disable-next-line functional/immutable-data
        fileInputRef.current.value = '';
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <div className="onb-progress">Step 2 of 4</div>
      <h1>Add what you have.</h1>
      <p className="lede">
        Upload proof of income, pay stubs, references, or ID — whatever you have ready. You can add more any time
        from your profile.
      </p>

      <div className="field" style={{ maxWidth: 420, marginBottom: 16 }}>
        <label htmlFor="onb-doc-type">Document type</label>
        <select
          id="onb-doc-type"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as DocumentType)}
          disabled={isUploading}
        >
          {DOCUMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {DOCUMENT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      <div className="field" style={{ maxWidth: 420, marginBottom: 20 }}>
        <label htmlFor="onb-doc-file">File</label>
        <input
          id="onb-doc-file"
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_MIME_TYPES.join(',')}
          disabled={isUploading}
        />
      </div>

      {error && (
        <p role="alert" style={{ color: 'var(--color-danger)', fontSize: 13.5, marginBottom: 16 }}>
          {error}
        </p>
      )}

      <button
        type="button"
        className="btn btn-sage"
        disabled={isUploading}
        aria-busy={isUploading}
        onClick={() => void handleUpload()}
        style={{ marginBottom: 32, alignSelf: 'flex-start' }}
      >
        <Icon name="Upload" size="sm" aria-hidden />
        {isUploading ? 'Uploading…' : 'Upload document'}
      </button>

      <div style={{ maxWidth: 640 }}>
        {documents.length === 0 ? (
          <p style={{ color: 'var(--fg-3)', fontSize: 13.5 }}>No documents uploaded yet.</p>
        ) : (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 8, listStyle: 'none', padding: 0, margin: 0 }}>
            {documents.map((doc) => (
              <li
                key={doc.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 16px',
                  background: 'var(--glass)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 12,
                }}
              >
                <span style={{ color: 'var(--color-sage-dark)' }}>
                  <Icon name="Doc" size="sm" />
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{DOCUMENT_TYPE_LABELS[doc.type]}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--fg-3)' }}>
                    {doc.fileName} · uploaded {dateFormatter.format(new Date(doc.uploadedAt))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="onb-actions">
        <button type="button" className="btn btn-soft" onClick={onBack}>
          <Icon name="ArrowLeft" size="sm" aria-hidden /> Back
        </button>
        <button type="button" className="btn btn-primary" onClick={onContinue}>
          Continue <Icon name="Arrow" size="sm" aria-hidden />
        </button>
      </div>
    </>
  );
}
