const PRINCIPLES = [
  {
    tag: '01 · Ownership',
    title: 'Your data is yours. Always.',
    body: 'Landlords can never upload documents on your behalf. You initiate every share, and you control it end to end.',
  },
  {
    tag: '02 · Sharing ≠ copying',
    title: 'Access is a window, not a file.',
    body: 'Landlords see a live view through your vault. Close the window and the view ends — instantly.',
  },
  {
    tag: '03 · Facts only',
    title: 'No scores. No ratings. No opinions.',
    body: 'We record verified events — a document added, access granted, access revoked. Never a score or a risk rating.',
  },
  {
    tag: '04 · Time-bound by default',
    title: 'Every share has an expiry.',
    body: 'Choose hours or days — never forever. After the window closes, access disappears automatically.',
  },
] as const;

/**
 * PrinciplesView — maps directly onto CLAUDE.md's Platform Constitution.
 * The design's "Facts only" bullet listed "identity confirmed" and "lease
 * signed" as example recorded events — neither exists at MVP (no identity
 * verification, no Lease object), so the example events here are ones the
 * schema actually produces (AuditEvent rows for document/grant actions).
 */
export function PrinciplesView() {
  return (
    <section
      className="section"
      style={{ background: 'var(--surface-2)', borderTop: '1px solid var(--border-1)', borderBottom: '1px solid var(--border-1)' }}
      id="principles"
    >
      <div className="section-inner">
        <div className="section-eyebrow">Our principles</div>
        <h2>Rules we won&apos;t bend.</h2>
        <p className="section-lede">
          Keyring runs on a public constitution. These aren&apos;t features — they&apos;re commitments.
        </p>
        <div className="principles">
          {PRINCIPLES.map((principle) => (
            <div className="principle" key={principle.tag}>
              <span className="pill pill-sage">{principle.tag}</span>
              <h4>{principle.title}</h4>
              <p>{principle.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
