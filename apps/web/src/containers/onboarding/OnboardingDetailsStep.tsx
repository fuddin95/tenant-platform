import { Icon } from '@/components/ui/Icon';

export type OnboardingDetailsStepProps = {
  readonly user: { readonly name: string; readonly email: string };
  readonly onContinue: () => void;
};

/**
 * Step 1 of 4. Profile has no editable name/phone/address fields of its
 * own (see CLAUDE.md's schema — Profile only owns Document + Reference) —
 * name and email are the account details captured at sign-up
 * (RegisterInput / SafeUser). This step is a read-only recap, not a form:
 * there is nothing here to write, only a fact to confirm before moving on.
 */
export default function OnboardingDetailsStep({ user, onContinue }: OnboardingDetailsStepProps) {
  return (
    <>
      <div className="onb-progress">Step 1 of 4</div>
      <h1>Welcome, {user.name}.</h1>
      <p className="lede">
        This is the name and email landlords will see alongside anything you choose to share with them.
      </p>

      <div className="card" style={{ maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: 'var(--color-sage-dark)' }}>
            <Icon name="User" size="md" />
          </span>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--fg-3)' }}>
              Name
            </div>
            <div style={{ fontSize: 15, fontWeight: 500 }}>{user.name}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: 'var(--color-sage-dark)' }}>
            <Icon name="FileText" size="md" />
          </span>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--fg-3)' }}>
              Email
            </div>
            <div style={{ fontSize: 15, fontWeight: 500 }}>{user.email}</div>
          </div>
        </div>
      </div>

      <div className="onb-actions">
        <button type="button" className="btn btn-primary" onClick={onContinue}>
          Continue <Icon name="Arrow" size="sm" aria-hidden />
        </button>
      </div>
    </>
  );
}
