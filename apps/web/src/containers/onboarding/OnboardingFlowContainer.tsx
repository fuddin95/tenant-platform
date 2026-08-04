'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import type { ProfileDocument, TenantReference } from '@/types/codecs';
import OnboardingDetailsStep from './OnboardingDetailsStep';
import OnboardingDocumentsStep from './OnboardingDocumentsStep';
import OnboardingReferencesStep from './OnboardingReferencesStep';
import OnboardingCompleteStep from './OnboardingCompleteStep';

const STEPS = [
  { title: 'Your details', sub: 'Confirm your account' },
  { title: 'Upload documents', sub: 'Whatever you have ready' },
  { title: 'Add references', sub: 'Landlords, employers' },
  { title: "You're set", sub: 'Vault ready' },
] as const;

type OnboardingUser = {
  readonly name: string;
  readonly email: string;
};

export type OnboardingFlowContainerProps = {
  readonly user: OnboardingUser;
  /** Already-uploaded documents/references, so re-visiting onboarding
   * (or starting it after adding things from /profile) doesn't lose
   * progress. Empty arrays for a brand-new tenant — the ordinary "nothing
   * here yet" case, not an error. */
  readonly initialDocuments: readonly ProfileDocument[];
  readonly initialReferences: readonly TenantReference[];
};

function OnboardingRail({ step }: { readonly step: number }) {
  return (
    <aside className="onb-rail">
      <span className="brand" style={{ cursor: 'default' }}>
        <span className="brand-mark">
          <Icon name="Logo" size="lg" />
        </span>
        Keyring
      </span>

      <div>
        <div
          style={{
            fontSize: 12,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--fg-3)',
            marginBottom: 14,
            paddingLeft: 14,
          }}
        >
          Set up your vault
        </div>
        <div className="onb-steps">
          {STEPS.map((s, i) => (
            <div key={s.title} className={`onb-step ${i < step ? 'done' : ''} ${i === step ? 'active' : ''}`}>
              <span className="onb-step-num">{i < step ? <Icon name="Check" size="xs" /> : i + 1}</span>
              <div>
                <div className="onb-step-title">{s.title}</div>
                <div className="onb-step-sub">{s.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          marginTop: 'auto',
          padding: 14,
          background: 'var(--glass)',
          borderRadius: 14,
          border: '1px solid var(--glass-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500, marginBottom: 4 }}>
          <Icon name="Lock" size="sm" /> Yours, always
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--fg-3)', lineHeight: 1.5 }}>
          Only you can see this until you choose to share it with a landlord. You can delete anything, any time.
        </div>
      </div>
    </aside>
  );
}

/**
 * Owns the onboarding wizard's step position and the running lists of
 * documents/references collected so far. `'use client'` is required for
 * that local step state — each step's own network calls are delegated to
 * the real server actions (requestUploadAction, addReferenceAction) inside
 * the step components themselves, not here.
 *
 * Unlike design-files/onboard.jsx (5 steps of government-ID capture +
 * liveness + a fake "Verifying…" spinner — all out of MVP scope per
 * CLAUDE.md), these 4 steps bind to the real Profile/Document/TenantReference
 * entities and never claim a verification the platform cannot perform
 * (Constitution Rule 5).
 */
export default function OnboardingFlowContainer({
  user,
  initialDocuments,
  initialReferences,
}: OnboardingFlowContainerProps) {
  const [step, setStep] = useState(0);
  const [documents, setDocuments] = useState<readonly ProfileDocument[]>(initialDocuments);
  const [references, setReferences] = useState<readonly TenantReference[]>(initialReferences);

  return (
    <div className="onb-shell">
      <OnboardingRail step={step} />
      <main className="onb-main">
        {step === 0 && <OnboardingDetailsStep user={user} onContinue={() => setStep(1)} />}

        {step === 1 && (
          <OnboardingDocumentsStep
            documents={documents}
            onDocumentAdded={(doc) => setDocuments((prev) => [...prev, doc])}
            onBack={() => setStep(0)}
            onContinue={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <OnboardingReferencesStep
            references={references}
            onReferenceAdded={(ref) => setReferences((prev) => [...prev, ref])}
            onBack={() => setStep(1)}
            onContinue={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <OnboardingCompleteStep documentCount={documents.length} referenceCount={references.length} />
        )}
      </main>
    </div>
  );
}
