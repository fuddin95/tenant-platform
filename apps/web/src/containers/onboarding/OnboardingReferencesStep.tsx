'use client';

import { useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { addReferenceAction } from '@/lib/actions/reference';
import type { AddReferenceState } from '@/lib/actions/reference';
import type { TenantReference } from '@/types/codecs';

export type OnboardingReferencesStepProps = {
  readonly references: readonly TenantReference[];
  readonly onReferenceAdded: (ref: TenantReference) => void;
  readonly onBack: () => void;
  readonly onContinue: () => void;
};

/**
 * Step 3 of 4. Wraps the same addReferenceAction server action ProfileForm
 * (apps/web/src/components/tenant/ProfileForm.tsx) uses, called directly
 * from the submit handler rather than via `useFormState`/`<form
 * action={addReferenceAction}>` — the installed react-dom (18.3.1) predates
 * those React 19/canary APIs (see the note in AuthFormContainer.tsx).
 * addReferenceAction only reports success/failure, not the created row, so
 * fields are kept controlled here — on success we already know exactly what
 * was submitted and can add it to the running list without a round trip.
 */
export default function OnboardingReferencesStep({
  references,
  onReferenceAdded,
  onBack,
  onContinue,
}: OnboardingReferencesStepProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState({ name: '', relationship: '', email: '', phone: '' });
  const [state, setState] = useState<AddReferenceState>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    try {
      const result = await addReferenceAction(null, formData);
      setState(result);
      if (result && 'success' in result) {
        onReferenceAdded({
          id: `local-${Date.now()}`,
          profileId: '',
          name: fields.name,
          relationship: fields.relationship,
          email: fields.email || null,
          phone: fields.phone || null,
          createdAt: new Date().toISOString(),
        });
        setFields({ name: '', relationship: '', email: '', phone: '' });
        formRef.current?.reset();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="onb-progress">Step 3 of 4</div>
      <h1>Who can vouch for you?</h1>
      <p className="lede">
        Add a previous landlord, employer, or other reference. Optional, but it helps landlords reach someone who
        knows your rental history.
      </p>

      <form
        ref={formRef}
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 420, marginBottom: 32 }}
      >
        <div className="field">
          <label htmlFor="ref-name">Name</label>
          <input
            id="ref-name"
            name="name"
            value={fields.name}
            onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
            placeholder="Reference name"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="ref-relationship">Relationship</label>
          <input
            id="ref-relationship"
            name="relationship"
            value={fields.relationship}
            onChange={(e) => setFields((f) => ({ ...f, relationship: e.target.value }))}
            placeholder="e.g. Previous landlord, Manager"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="ref-email">Email</label>
          <input
            id="ref-email"
            name="email"
            type="email"
            value={fields.email}
            onChange={(e) => setFields((f) => ({ ...f, email: e.target.value }))}
            placeholder="reference@example.com"
          />
        </div>
        <div className="field">
          <label htmlFor="ref-phone">Phone</label>
          <input
            id="ref-phone"
            name="phone"
            type="tel"
            value={fields.phone}
            onChange={(e) => setFields((f) => ({ ...f, phone: e.target.value }))}
            placeholder="+1 (555) 000-0000"
          />
        </div>

        {state && 'error' in state && (
          <p role="alert" style={{ color: 'var(--color-danger)', fontSize: 13.5 }}>
            {state.error}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-sage"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          style={{ alignSelf: 'flex-start' }}
        >
          {isSubmitting ? 'Adding…' : 'Add reference'}
        </button>
      </form>

      <div style={{ maxWidth: 640 }}>
        {references.length === 0 ? (
          <p style={{ color: 'var(--fg-3)', fontSize: 13.5 }}>No references added yet.</p>
        ) : (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 8, listStyle: 'none', padding: 0, margin: 0 }}>
            {references.map((ref) => (
              <li
                key={ref.id}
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
                  <Icon name="Users" size="sm" />
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{ref.name}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--fg-3)' }}>
                    {ref.relationship}
                    {ref.email || ref.phone ? ` · ${ref.email || ref.phone}` : ''}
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
