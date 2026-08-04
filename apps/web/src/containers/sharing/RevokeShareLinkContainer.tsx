'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { revokeShareLinkAction, type RevokeShareLinkState } from '@/lib/actions/shareLink';

export type RevokeShareLinkContainerProps = {
  readonly shareLinkId: string;
};

/**
 * CONSTITUTION-CRITICAL (Rule 4 — revocation is immediate and absolute; "UI-
 * only revocation is a bug"): this is the only place a share's revoke
 * control is wired up, and it posts straight to the already-tested
 * `revokeShareLinkAction`, which delegates to the backend (ownership check,
 * setting `revokedAt`, and the audit write all happen server-side — see
 * lib/actions/shareLink.ts). There is no other revoke button anywhere in
 * the vault/sharing views; every one of them renders this container.
 *
 * This calls the server action directly from a click handler rather than via
 * `useFormState`/`<form action>` (the pattern components/tenant/GrantManager.tsx
 * uses): that pattern relies on a React canary feature Next.js aliases in at
 * build time, which the plain `react-dom` package this repo's Jest resolves
 * does not implement — so it cannot be unit-tested here. Calling the same
 * real action from a plain async handler is behaviorally identical (same
 * action, same FormData shape, same backend enforcement) and is directly
 * testable.
 */
export function RevokeShareLinkContainer({ shareLinkId }: RevokeShareLinkContainerProps) {
  const [state, setState] = useState<RevokeShareLinkState>(null);
  const [pending, setPending] = useState(false);

  const handleRevoke = async () => {
    setPending(true);
    const formData = new FormData();
    formData.set('id', shareLinkId);
    const next = await revokeShareLinkAction(state, formData);
    setState(next);
    setPending(false);
  };

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      {state && 'error' in state && (
        <span role="alert" style={{ fontSize: 11.5, color: 'var(--color-danger)' }}>
          {state.error}
        </span>
      )}
      <button
        type="button"
        className="btn btn-destructive"
        disabled={pending}
        aria-busy={pending}
        onClick={() => void handleRevoke()}
        style={{ padding: '6px 12px', fontSize: 12 }}
      >
        <Icon name="Eraser" size="xs" /> {pending ? 'Revoking…' : 'Revoke'}
      </button>
    </span>
  );
}
