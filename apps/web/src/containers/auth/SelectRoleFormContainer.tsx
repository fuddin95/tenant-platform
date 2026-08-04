'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { selectRole } from '@/lib/actions/selectRole';

type Role = 'TENANT' | 'LANDLORD';

const OPTIONS: ReadonlyArray<{
  readonly role: Role;
  readonly label: string;
  readonly sub: string;
  readonly icon: 'User' | 'Building';
}> = [
  { role: 'TENANT', label: "I'm a Tenant", sub: 'Apply for rentals', icon: 'User' },
  { role: 'LANDLORD', label: "I'm a Landlord", sub: 'List and manage properties', icon: 'Building' },
];

/**
 * Finishes a Google OAuth registration by submitting the user's chosen role.
 * `selectRole` (lib/actions/selectRole.ts) takes the role directly (not
 * FormData) and always redirects — on success to /onboarding (tenant) or
 * /dashboard (landlord), on failure back to /auth/signin with an error key
 * — so it's called straight from onClick rather than bound to a `<form
 * action>`. (The installed react-dom, 18.3.1, predates React's native form
 * action handling — see the longer note in AuthFormContainer.tsx.)
 */
export default function SelectRoleFormContainer() {
  const [submittingRole, setSubmittingRole] = useState<Role | null>(null);

  const handleSelect = async (role: Role) => {
    setSubmittingRole(role);
    try {
      await selectRole(role);
    } finally {
      setSubmittingRole(null);
    }
  };

  return (
    <div className="doc-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', maxWidth: 480, margin: '0 auto' }}>
      {OPTIONS.map((opt) => {
        const pending = submittingRole === opt.role;
        return (
          <button
            key={opt.role}
            type="button"
            className="doc-card"
            disabled={submittingRole !== null}
            aria-busy={pending}
            onClick={() => void handleSelect(opt.role)}
            style={{ width: '100%', textAlign: 'center', cursor: submittingRole ? 'wait' : 'pointer' }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
              <span style={{ color: 'var(--color-sage-dark)' }}>
                <Icon name={opt.icon} size="lg" />
              </span>
            </div>
            <h4>{pending ? 'Setting up…' : opt.label}</h4>
            <p>{opt.sub}</p>
          </button>
        );
      })}
    </div>
  );
}
