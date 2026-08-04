import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

/** CTAView — the closing call-to-action band. */
export function CTAView() {
  return (
    <section className="cta-band">
      <h2>
        Upload once. <em style={{ fontStyle: 'italic', color: 'var(--color-sage-dark)' }}>Rent everywhere.</em>
      </h2>
      <p>Build your vault in under five minutes. Free for tenants — always.</p>
      <Link href="/auth/signin" className="btn btn-primary btn-lg">
        Get early access <Icon name="Arrow" size="xs" aria-hidden />
      </Link>
    </section>
  );
}
