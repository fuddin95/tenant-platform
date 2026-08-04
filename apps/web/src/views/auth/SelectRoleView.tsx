import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import SelectRoleFormContainer from '@/containers/auth/SelectRoleFormContainer';

/**
 * The one-more-step screen shown after a brand-new Google sign-in, before
 * the backend has created a Landlord/Tenant row (Constitution: no account
 * is created without an explicit, user-chosen role). Not part of
 * design-files/auth.jsx — that file only covers OAuth buttons + a 6-digit
 * email code — but reuses the same centered glass-card chrome as this
 * screen's sibling in that file (VerifyEmail) for visual consistency.
 */
export function SelectRoleView() {
  return (
    <div
      className="screen screen-enter"
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', padding: 40 }}
    >
      <div style={{ width: '100%', maxWidth: 560, textAlign: 'center' }}>
        <Link href="/" className="brand" style={{ justifyContent: 'center', marginBottom: 40 }}>
          <span className="brand-mark">
            <Icon name="Logo" size="lg" />
          </span>
          Keyring
        </Link>

        <h1 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: 40, margin: '0 0 10px' }}>
          How will you use Keyring?
        </h1>
        <p style={{ color: 'var(--fg-2)', fontSize: 15, lineHeight: 1.5, margin: '0 0 32px' }}>
          One more step to finish signing in with Google.
        </p>

        <SelectRoleFormContainer />
      </div>
    </div>
  );
}

export default SelectRoleView;
