import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

export type OnboardingCompleteStepProps = {
  readonly documentCount: number;
  readonly referenceCount: number;
};

/**
 * Step 4 of 4. No "Verified" badge, no score, no verifying-spinner theatre —
 * the platform has no verifier (Constitution Rule 5). This only restates
 * counts of what was actually uploaded/added in this session; if a tenant
 * skipped a step, it says so plainly rather than implying completeness.
 */
export default function OnboardingCompleteStep({ documentCount, referenceCount }: OnboardingCompleteStepProps) {
  return (
    <div className="success">
      <div className="success-mark">
        <Icon name="CheckBold" size="xl" />
      </div>
      <h1>Your vault is ready.</h1>
      <p>
        Sharing your documents with a landlord is one tap from here — and one tap to revoke access, any time.
      </p>

      <div className="success-card">
        <div className="success-card-inner">
          <div style={{ display: 'flex', gap: 22, fontSize: 12.5, color: 'var(--fg-2)' }}>
            <div>
              <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.7 }}>
                Documents
              </div>
              <div style={{ fontWeight: 500, color: 'var(--fg-1)', marginTop: 2 }}>
                {documentCount} uploaded
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.7 }}>
                References
              </div>
              <div style={{ fontWeight: 500, color: 'var(--fg-1)', marginTop: 2 }}>
                {referenceCount} added
              </div>
            </div>
          </div>
        </div>
      </div>

      <Link href="/profile" className="btn btn-primary btn-lg">
        Go to my profile <Icon name="Arrow" size="sm" aria-hidden />
      </Link>
    </div>
  );
}
