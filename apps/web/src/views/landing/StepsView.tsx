/**
 * StepsView — "How it works" section.
 *
 * The design's three steps were: verify identity (government ID + selfie
 * match), share with limits, and "sign a lease" — a Lease object doesn't
 * exist in this platform (CLAUDE.md's three core objects at MVP are
 * Property, Application, and Profile; identity verification is explicitly
 * out of MVP scope). Step 1 is rewritten around uploading documents to the
 * vault, and step 3 is rewritten around submitting an Application and
 * revoking access afterward, instead of e-signing a lease.
 */
export function StepsView() {
  return (
    <section className="section" style={{ paddingTop: 0 }} id="how-it-works">
      <div className="section-inner">
        <div className="section-eyebrow">How it works</div>
        <h2>
          Three steps. <em style={{ fontStyle: 'italic', color: 'var(--color-sage-dark)' }}>One vault.</em>
        </h2>
        <p className="section-lede">From signup to a confident application — usually under five minutes.</p>
        <div className="steps">
          <div className="step">
            <div className="step-num">01</div>
            <h3>Build your vault</h3>
            <p>
              Upload your government ID, pay stubs, and references once. Everything is stored
              encrypted, in Canada.
            </p>
            <div
              className="step-illus"
              style={{ background: 'linear-gradient(135deg, var(--color-cream), var(--surface-2))' }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '20% 25%',
                  borderRadius: 8,
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border-1)',
                  boxShadow: 'var(--shadow-md)',
                }}
              >
                <div style={{ padding: 12, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--fg-3)' }}>
                  PASSPORT — CAN
                  <br />
                  <span style={{ color: 'var(--fg-1)' }}>•••• •••• 7421</span>
                </div>
              </div>
            </div>
          </div>

          <div className="step">
            <div className="step-num">02</div>
            <h3>Share, with limits</h3>
            <p>
              Grant a landlord time-bound view access to exactly the documents they need.
              They see a live view — never a downloadable copy.
            </p>
            <div className="step-illus" style={{ background: 'var(--color-sage-light)' }}>
              <div
                style={{
                  position: 'absolute',
                  left: '20%',
                  right: '20%',
                  top: '30%',
                  padding: 12,
                  background: 'var(--surface-1)',
                  borderRadius: 10,
                  boxShadow: 'var(--shadow-md)',
                  fontSize: 11,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontWeight: 500 }}>Access window</span>
                  <span style={{ color: 'var(--color-sage-dark)' }}>24h</span>
                </div>
                <div className="access-meter">
                  <span className="access-meter-bar" style={{ right: '30%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="step">
            <div className="step-num">03</div>
            <h3>Apply, and stay in control</h3>
            <p>
              Submit your application with access already granted. Once you&apos;ve signed
              somewhere, revoke every other landlord&apos;s access in one tap.
            </p>
            <div className="step-illus">
              <div
                style={{
                  position: 'absolute',
                  inset: '15% 20%',
                  background: 'var(--surface-1)',
                  borderRadius: 6,
                  border: '1px solid var(--border-1)',
                  boxShadow: 'var(--shadow-md)',
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>1224 Queen St W</span>
                  <span
                    className="pill"
                    style={{ padding: '3px 8px', fontSize: 10.5, background: 'var(--surface-2)' }}
                  >
                    Access ended
                  </span>
                </div>
                <div style={{ height: 3, background: 'var(--border-2)', borderRadius: 2, width: '80%' }} />
                <div style={{ height: 3, background: 'var(--border-2)', borderRadius: 2, width: '55%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
