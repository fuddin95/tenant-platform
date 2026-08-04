import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import AuthFormContainer from '@/containers/auth/AuthFormContainer';

export type SignInViewProps = {
  readonly error: string | null;
  readonly initialMode: 'signin' | 'signup';
};

/**
 * Split art/form layout from design-files/auth.jsx, ported onto the real
 * email+password + Google auth mechanics (see AuthFormContainer). The
 * design's `.auth-art` panel hotlinks an Unsplash photo — this uses a
 * gradient built from the liquid-glass palette tokens (--liq-1.. --liq-5)
 * instead, so production never depends on an external image host.
 */
export function SignInView({ error, initialMode }: SignInViewProps) {
  return (
    <div className="auth-shell">
      <aside className="auth-art">
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(120% 90% at 15% 10%, var(--liq-1) 0%, transparent 55%), ' +
              'radial-gradient(110% 90% at 85% 30%, var(--liq-2) 0%, transparent 50%), ' +
              'radial-gradient(120% 100% at 30% 95%, var(--liq-4) 0%, transparent 55%)',
            opacity: 0.4,
            filter: 'saturate(140%)',
          }}
        />

        <Link href="/" className="brand" style={{ position: 'relative' }}>
          <span className="brand-mark">
            <Icon name="Logo" size="lg" />
          </span>
          Keyring
        </Link>

        <div style={{ position: 'relative' }}>
          <p className="auth-art-quote">
            &ldquo;I emailed my passport to seven landlords in one weekend.{' '}
            <em>Keyring is the first time I felt safe.</em>&rdquo;
          </p>
          <p className="auth-art-cite">— Priya M., tenant · Toronto, ON</p>
        </div>
      </aside>

      <div className="auth-form-wrap">
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 32 }}>
          <Link href="/" className="btn btn-soft">
            <Icon name="ArrowLeft" size="sm" aria-hidden />
            Back
          </Link>
        </div>

        <AuthFormContainer error={error} initialMode={initialMode} />
      </div>
    </div>
  );
}

export default SignInView;
