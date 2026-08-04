const TENANT_PAIN_POINTS = [
  'Emails ID and pay stubs to strangers, with no expiry.',
  "No way to revoke access once a file is forwarded.",
  'Re-uploads the same documents for every application.',
  'No record of who saw their information, or when.',
] as const;

const KEYRING_BENEFITS = [
  'One vault, every application — upload once, reuse everywhere.',
  'Time-bound view links — set hours or days, never forever.',
  "Revoke any landlord's access in one tap.",
  'A clear, permanent log of who saw what, and when.',
] as const;

/**
 * TrustGapView — "the trust gap" comparison section. The design's right
 * column claims "Government ID confirmed in minutes" — identity
 * verification is explicitly out of MVP scope (CLAUDE.md), so that bullet
 * is replaced with the vault-reuse value prop the platform actually
 * delivers.
 */
export function TrustGapView() {
  return (
    <section className="section">
      <div className="section-inner">
        <div className="section-eyebrow">The trust gap</div>
        <h2>
          Renting today asks too much
          <br />
          from <em style={{ fontStyle: 'italic', color: 'var(--color-sage-dark)' }}>both sides.</em>
        </h2>
        <p className="section-lede">
          Tenants are pressured to email IDs and pay stubs to strangers. Landlords get
          unverifiable PDFs and screenshots that are easy to fake or forward. Keyring closes
          the gap with a shared vault, time-bound access, and a full audit trail.
        </p>
        <div className="split">
          <div>
            <span className="pill pill-cream">Tenants today</span>
            <h3 style={{ marginTop: 14 }}>Share too much, control too little.</h3>
            <ul className="split-list">
              {TENANT_PAIN_POINTS.map((point) => (
                <li key={point}>
                  <span className="badge">→</span> {point}
                </li>
              ))}
            </ul>
          </div>
          <div style={{ background: 'var(--surface-2)' }}>
            <span className="pill pill-sage">Tenants on Keyring</span>
            <h3 style={{ marginTop: 14 }}>Share access — not files.</h3>
            <ul className="split-list">
              {KEYRING_BENEFITS.map((point) => (
                <li key={point}>
                  <span
                    className="badge"
                    style={{ background: 'var(--color-sage-light)', color: 'var(--color-sage-dark)' }}
                  >
                    ✓
                  </span>{' '}
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
