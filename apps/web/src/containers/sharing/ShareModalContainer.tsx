'use client';

import { cloneElement, useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { createShareLinkAction, type CreateShareLinkState } from '@/lib/actions/shareLink';
import type { FactCategory } from '@/types/codecs';
import {
  ShareSheetView,
  type RecipientFields,
  type ShareSheetStep,
} from '@/views/sharing/ShareSheetView';
import { REQUIRED_FACT, SHARE_PRESETS, type SharePresetId } from '@/views/sharing/constants';
import {
  addDaysFromToday,
  formatDuration,
  formatExpiryPreview,
  minSelectableDate,
} from '@/views/sharing/dateHelpers';

const DEFAULT_PRESET: SharePresetId = 'application';

function defaultScopeFor(presetId: SharePresetId): ReadonlySet<FactCategory> {
  const preset = SHARE_PRESETS.find((p) => p.id === presetId);
  return new Set(preset && preset.facts.length > 0 ? preset.facts : [REQUIRED_FACT]);
}

function defaultDateFor(presetId: SharePresetId): string {
  const preset = SHARE_PRESETS.find((p) => p.id === presetId);
  return addDaysFromToday(preset?.days ?? 7);
}

function SendLinkButton({
  pending,
  disabled,
  onClick,
}: {
  readonly pending: boolean;
  readonly disabled: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="btn btn-primary"
      disabled={disabled || pending}
      aria-busy={pending}
      onClick={onClick}
    >
      {pending ? 'Sending…' : 'Send secure link'}
    </button>
  );
}

/**
 * Owns every piece of the share wizard's state and wires the final step to
 * the real, already-tested `createShareLinkAction` (Rule 2: the raw token
 * comes back exactly once, in that action's response — nothing here ever
 * tries to re-fetch or re-derive it). Unmounted whenever the modal closes,
 * which is what resets the wizard: a fresh mount gets fresh useState
 * initial values, so a tenant creating a second share never sees the
 * previous one's leftover state.
 *
 * Calls the server action from a plain async click handler rather than via
 * `useFormState`/`<form action>` — see RevokeShareLinkContainer.tsx's doc
 * comment for why: that pattern needs a React canary feature this repo's
 * Jest can't resolve, so it isn't unit-testable here. This calls the exact
 * same real action with the exact same FormData shape.
 */
function ShareModalWizard({ onRequestClose }: { readonly onRequestClose: () => void }) {
  const [result, setResult] = useState<CreateShareLinkState>(null);
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState<ShareSheetStep>(0);
  const [recipient, setRecipient] = useState<RecipientFields>({
    name: '',
    email: '',
    relation: 'Landlord',
  });
  const [presetId, setPresetId] = useState<SharePresetId>(DEFAULT_PRESET);
  const [scope, setScope] = useState<ReadonlySet<FactCategory>>(defaultScopeFor(DEFAULT_PRESET));
  const [expiresAt, setExpiresAt] = useState(defaultDateFor(DEFAULT_PRESET));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (result && 'success' in result) setStep(3);
  }, [result]);

  const handlePresetSelect = (id: SharePresetId) => {
    setPresetId(id);
    const preset = SHARE_PRESETS.find((p) => p.id === id);
    if (preset && preset.facts.length > 0) setScope(new Set(preset.facts));
    if (preset?.days) setExpiresAt(addDaysFromToday(preset.days));
  };

  const handleToggleFact = (fact: FactCategory) => {
    if (fact === REQUIRED_FACT) return;
    setScope((prev) => {
      const next = new Set(prev);
      if (next.has(fact)) next.delete(fact);
      else next.add(fact);
      return next;
    });
  };

  const handleContinue = () => setStep((s) => (s < 2 ? ((s + 1) as ShareSheetStep) : s));
  const handleBack = () => setStep((s) => (s > 0 ? ((s - 1) as ShareSheetStep) : s));

  const errorMessage = result && 'error' in result ? result.error : null;
  const createdLink = result && 'success' in result ? result.link : null;

  const handleSubmit = async () => {
    setPending(true);
    const formData = new FormData();
    formData.set('recipientName', recipient.name);
    formData.set('recipientEmail', recipient.email);
    formData.set('relation', recipient.relation);
    formData.set('expiresAt', expiresAt);
    scope.forEach((fact) => formData.append('allowedFacts', fact));
    const next = await createShareLinkAction(result, formData);
    setResult(next);
    setPending(false);
  };

  const handleCopyLink = () => {
    if (!createdLink) return;
    // Clipboard write only — no network call, nothing document-related; this
    // is not a path that reads tenant documents (Rule 3 is not implicated).
    void navigator.clipboard.writeText(createdLink).then(() => setCopied(true));
  };

  const canContinue =
    step === 0
      ? recipient.name.trim().length > 0 && recipient.email.trim().length > 0
      : scope.size > 0 && expiresAt.length > 0;

  return (
    <ShareSheetView
      step={step}
      recipient={recipient}
      onRecipientChange={setRecipient}
      presetId={presetId}
      onPresetSelect={handlePresetSelect}
      scope={scope}
      onToggleFact={handleToggleFact}
      expiresAt={expiresAt}
      onExpiresAtChange={setExpiresAt}
      minDate={minSelectableDate()}
      durationLabel={formatDuration(expiresAt)}
      expiryPreviewLabel={formatExpiryPreview(expiresAt)}
      onBack={handleBack}
      onContinue={handleContinue}
      canContinue={canContinue}
      onClose={onRequestClose}
      errorMessage={errorMessage}
      createdLink={createdLink}
      onCopyLink={handleCopyLink}
      copied={copied}
      submitSlot={
        <SendLinkButton pending={pending} disabled={!canContinue} onClick={() => void handleSubmit()} />
      }
    />
  );
}

export type ShareModalContainerProps = {
  /** Cloned with an onClick that opens the modal — lets each call site (the
   * vault banner, the "New share" card, etc.) supply its own button while
   * sharing one modal implementation. */
  readonly trigger: ReactElement<{ readonly onClick?: () => void }>;
};

export function ShareModalContainer({ trigger }: ShareModalContainerProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {cloneElement(trigger, { onClick: () => setIsOpen(true) })}
      {isOpen && <ShareModalWizard onRequestClose={() => setIsOpen(false)} />}
    </>
  );
}
