import React from 'react';
import { Icon } from '@/components/ui/Icon';
import type { FactCategory } from '@/types/codecs';
import {
  FACT_LABELS,
  FACT_DESCRIPTIONS,
  FACT_OPTIONS,
  REQUIRED_FACT,
  RELATION_OPTIONS,
  SHARE_PRESETS,
  type SharePresetId,
} from './constants';

export type RecipientFields = {
  readonly name: string;
  readonly email: string;
  readonly relation: string;
};

export type ShareSheetStep = 0 | 1 | 2 | 3;

export type ShareSheetViewProps = {
  readonly step: ShareSheetStep;
  readonly recipient: RecipientFields;
  readonly onRecipientChange: (next: RecipientFields) => void;
  readonly presetId: SharePresetId;
  readonly onPresetSelect: (id: SharePresetId) => void;
  readonly scope: ReadonlySet<FactCategory>;
  readonly onToggleFact: (fact: FactCategory) => void;
  readonly expiresAt: string;
  readonly onExpiresAtChange: (date: string) => void;
  readonly minDate: string;
  readonly durationLabel: string;
  readonly expiryPreviewLabel: string;
  readonly onBack: () => void;
  readonly onContinue: () => void;
  readonly canContinue: boolean;
  readonly onClose: () => void;
  /** Safe, user-facing text only — api.ts guarantees this never carries raw
   * backend error detail (see lib/actions/shareLink.ts's `messageFor`). */
  readonly errorMessage: string | null;
  /** The one-time link. Only ever populated after a successful creation —
   * the raw token cannot be fetched again (Rule 2), so this is not re-derived
   * from any later read. */
  readonly createdLink: string | null;
  readonly onCopyLink: () => void;
  readonly copied: boolean;
  /** The real "Send secure link" submit button, supplied by the container so
   * it can read useFormStatus() from inside the enclosing <form> — see
   * containers/sharing/ShareModalContainer.tsx for why this can't live here. */
  readonly submitSlot: React.ReactNode;
};

const STEP_TITLES: Record<ShareSheetStep, string> = {
  0: 'Who are you sharing with?',
  1: 'What can they see?',
  2: 'Review and send.',
  3: 'Access granted.',
};

function RecipientStep({
  recipient,
  onRecipientChange,
}: {
  readonly recipient: RecipientFields;
  readonly onRecipientChange: (next: RecipientFields) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <p style={{ color: 'var(--fg-2)', margin: 0, fontSize: 14.5 }}>
        We&apos;ll create a one-time secure link. They don&apos;t need a Keyring account to view it.
      </p>
      <div className="field">
        <label htmlFor="share-recipient-name">Name</label>
        <input
          id="share-recipient-name"
          value={recipient.name}
          onChange={(e) => onRecipientChange({ ...recipient, name: e.target.value })}
          placeholder="Sam Chen"
        />
      </div>
      <div className="field">
        <label htmlFor="share-recipient-email">Email</label>
        <input
          id="share-recipient-email"
          type="email"
          value={recipient.email}
          onChange={(e) => onRecipientChange({ ...recipient, email: e.target.value })}
          placeholder="sam@queenstreetrentals.ca"
        />
      </div>
      <div>
        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--fg-2)', marginBottom: 8, display: 'block' }}>
          Relationship
        </span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {RELATION_OPTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRecipientChange({ ...recipient, relation: r })}
              className="pill"
              aria-pressed={recipient.relation === r}
              style={{
                cursor: 'pointer',
                border: 0,
                background: recipient.relation === r ? 'var(--fg-1)' : 'var(--bg-2)',
                color: recipient.relation === r ? 'var(--bg-1)' : 'var(--fg-2)',
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ScopeStep({
  presetId,
  onPresetSelect,
  scope,
  onToggleFact,
  expiresAt,
  onExpiresAtChange,
  minDate,
  durationLabel,
}: Pick<
  ShareSheetViewProps,
  'presetId' | 'onPresetSelect' | 'scope' | 'onToggleFact' | 'expiresAt' | 'onExpiresAtChange' | 'minDate' | 'durationLabel'
>) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--fg-2)', marginBottom: 10 }}>
          Choose a preset
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
          {SHARE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPresetSelect(p.id)}
              className={`doc-card ${presetId === p.id ? 'selected' : ''}`}
              style={{ padding: 14, textAlign: 'left' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <b style={{ fontSize: 14 }}>{p.label}</b>
                {p.durationLabel && (
                  <span style={{ fontSize: 12, color: 'var(--fg-3)' }}>{p.durationLabel}</span>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--fg-3)', lineHeight: 1.4 }}>{p.hint}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--fg-2)', marginBottom: 10 }}>
          What they&apos;ll see
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {FACT_OPTIONS.map((fact) => {
            const on = scope.has(fact);
            const required = fact === REQUIRED_FACT;
            return (
              <label
                key={fact}
                className="verifying-check"
                style={{
                  cursor: required ? 'not-allowed' : 'pointer',
                  background: on ? 'var(--color-sage-light)' : 'var(--bg-1)',
                  borderColor: on ? 'transparent' : 'var(--border-1)',
                  color: on ? 'var(--color-sage-dark)' : 'var(--fg-1)',
                  opacity: required ? 0.95 : 1,
                }}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => onToggleFact(fact)}
                  disabled={required}
                  // Visually hidden, not display:none: the custom span below
                  // is the visual indicator, but the real input must stay
                  // focusable and in the accessibility tree (P7 — keyboard
                  // operability, screen readers) — display:none would strip
                  // both.
                  style={{
                    position: 'absolute',
                    width: 1,
                    height: 1,
                    padding: 0,
                    margin: -1,
                    overflow: 'hidden',
                    clip: 'rect(0,0,0,0)',
                    whiteSpace: 'nowrap',
                    border: 0,
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 5,
                    background: on ? 'var(--color-sage)' : 'var(--bg-1)',
                    border: `1.5px solid ${on ? 'var(--color-sage)' : 'var(--border-2)'}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    flex: '0 0 auto',
                  }}
                >
                  {on && <Icon name="Check" size="xs" />}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500 }}>
                    {FACT_LABELS[fact]}{' '}
                    {required && (
                      <span style={{ fontSize: 11, color: 'var(--fg-3)', fontWeight: 400 }}>· required</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12.5, color: on ? 'var(--color-sage-dark)' : 'var(--fg-3)', marginTop: 2 }}>
                    {FACT_DESCRIPTIONS[fact]}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span className="field" style={{ display: 'inline' }}>
            <label htmlFor="share-expires-at">Access window ends</label>
          </span>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22, color: 'var(--color-sage-dark)' }}>
            {durationLabel}
          </div>
        </div>
        <input
          id="share-expires-at"
          type="date"
          min={minDate}
          required
          value={expiresAt}
          onChange={(e) => onExpiresAtChange(e.target.value)}
          style={{
            padding: '10px 14px',
            borderRadius: 12,
            border: '1px solid var(--border-1)',
            background: 'var(--bg-1)',
            color: 'var(--fg-1)',
            fontSize: 14,
          }}
        />
        <p style={{ marginTop: 6, fontSize: 12, color: 'var(--fg-3)' }}>
          Required — access cannot be open-ended.
        </p>
      </div>
    </div>
  );
}

function ConfirmStep({
  recipient,
  scope,
  expiryPreviewLabel,
  durationLabel,
}: Pick<ShareSheetViewProps, 'recipient' | 'scope' | 'expiryPreviewLabel' | 'durationLabel'>) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card" style={{ padding: 22, background: 'var(--bg-2)' }}>
        <div
          style={{
            fontSize: 12,
            color: 'var(--fg-3)',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            marginBottom: 4,
          }}
        >
          Sharing with
        </div>
        <div style={{ fontSize: 18, fontWeight: 500 }}>
          {recipient.name}{' '}
          <span style={{ color: 'var(--fg-3)', fontWeight: 400, fontSize: 14 }}>· {recipient.relation}</span>
        </div>
        <div style={{ fontSize: 13.5, color: 'var(--fg-2)', marginTop: 2 }}>{recipient.email}</div>
      </div>

      <div className="card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Window
            </div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 24, color: 'var(--fg-1)', marginTop: 2 }}>
              {durationLabel}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: 'var(--fg-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Expires
            </div>
            <div style={{ fontSize: 14, color: 'var(--fg-1)', marginTop: 2 }}>{expiryPreviewLabel}</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {[...scope].map((fact) => (
            <span key={fact} className="pill pill-sage" style={{ padding: '4px 10px', fontSize: 11.5 }}>
              <Icon name="Check" size="xs" /> {FACT_LABELS[fact]}
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 10,
          padding: '14px 16px',
          background: 'var(--color-cream)',
          borderRadius: 12,
          border: '1px solid var(--border-1)',
        }}
      >
        <span style={{ color: 'var(--color-sage-dark)', flex: '0 0 auto', marginTop: 1 }}>
          <Icon name="Shield" size="sm" />
        </span>
        <div style={{ fontSize: 13, color: 'var(--fg-2)', lineHeight: 1.5 }}>
          They&apos;ll see these facts in a browser — never as downloadable files. You can revoke this access at any
          moment from your vault.
        </div>
      </div>
    </div>
  );
}

function SuccessStep({
  recipient,
  durationLabel,
  createdLink,
  onCopyLink,
  copied,
  onClose,
}: Pick<ShareSheetViewProps, 'recipient' | 'durationLabel' | 'createdLink' | 'onCopyLink' | 'copied' | 'onClose'>) {
  return (
    <div style={{ textAlign: 'center', padding: '20px 0' }}>
      <div className="success-mark" style={{ width: 72, height: 72, marginBottom: 18, margin: '0 auto 18px' }}>
        <Icon name="CheckBold" size="lg" />
      </div>
      <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '0 0 6px', fontWeight: 400 }}>Sent.</h3>
      <p style={{ color: 'var(--fg-2)', maxWidth: 360, margin: '0 auto 22px', fontSize: 14.5 }}>
        A secure one-time link was created for <b style={{ color: 'var(--fg-1)' }}>{recipient.email}</b>. It expires
        in {durationLabel}.
      </p>
      <div
        style={{
          display: 'flex',
          gap: 8,
          padding: '12px 14px',
          background: 'var(--bg-2)',
          borderRadius: 12,
          border: '1px solid var(--border-1)',
          alignItems: 'center',
          maxWidth: 420,
          margin: '0 auto',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 12.5,
            color: 'var(--fg-2)',
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            textAlign: 'left',
          }}
        >
          {createdLink}
        </span>
        <button type="button" className="btn btn-soft" style={{ padding: '6px 12px', fontSize: 12 }} onClick={onCopyLink}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p style={{ fontSize: 12, color: 'var(--fg-3)', maxWidth: 360, margin: '10px auto 0' }}>
        This is the only time this link is shown — copy it now. Keyring only ever stores a digest of it, not the
        link itself.
      </p>
      <button type="button" className="btn btn-primary" style={{ marginTop: 22 }} onClick={onClose}>
        Done
      </button>
    </div>
  );
}

/**
 * ShareSheetView — the multi-step share wizard's presentation. All state
 * (current step, form field values, the useFormState result) is owned by
 * containers/sharing/ShareModalContainer.tsx; this file only renders it and
 * reports user intent back via callbacks.
 */
export function ShareSheetView(props: ShareSheetViewProps) {
  const { step, onClose } = props;

  return (
    <div className="modal-shroud" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-sheet-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <div className="section-eyebrow" style={{ fontSize: 11 }}>
              Step {Math.min(step + 1, 3)} of 3
            </div>
            <h2 className="modal-title" id="share-sheet-title">
              {STEP_TITLES[step]}
            </h2>
          </div>
          <button type="button" className="btn btn-soft" onClick={onClose} style={{ padding: '8px 12px' }}>
            Close
          </button>
        </div>

        <div className="modal-body">
          {props.errorMessage && (
            <p
              role="alert"
              style={{
                marginBottom: 16,
                fontSize: 13.5,
                color: 'var(--color-danger)',
                background: 'var(--color-danger-bg)',
                padding: '10px 14px',
                borderRadius: 10,
              }}
            >
              {props.errorMessage}
            </p>
          )}

          {step === 0 && (
            <RecipientStep recipient={props.recipient} onRecipientChange={props.onRecipientChange} />
          )}
          {step === 1 && (
            <ScopeStep
              presetId={props.presetId}
              onPresetSelect={props.onPresetSelect}
              scope={props.scope}
              onToggleFact={props.onToggleFact}
              expiresAt={props.expiresAt}
              onExpiresAtChange={props.onExpiresAtChange}
              minDate={props.minDate}
              durationLabel={props.durationLabel}
            />
          )}
          {step === 2 && (
            <ConfirmStep
              recipient={props.recipient}
              scope={props.scope}
              expiryPreviewLabel={props.expiryPreviewLabel}
              durationLabel={props.durationLabel}
            />
          )}
          {step === 3 && (
            <SuccessStep
              recipient={props.recipient}
              durationLabel={props.durationLabel}
              createdLink={props.createdLink}
              onCopyLink={props.onCopyLink}
              copied={props.copied}
              onClose={props.onClose}
            />
          )}
        </div>

        {step < 3 && (
          <div className="modal-foot">
            {step > 0 ? (
              <button type="button" className="btn btn-soft" onClick={props.onBack}>
                <Icon name="ArrowLeft" size="sm" /> Back
              </button>
            ) : (
              <span />
            )}
            {step === 2 ? (
              props.submitSlot
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={props.onContinue}
                disabled={!props.canContinue}
              >
                Continue <Icon name="Arrow" size="sm" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
