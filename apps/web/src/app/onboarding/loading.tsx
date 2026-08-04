// Route-segment loading UI (Next.js App Router convention) — the "loading"
// state of CLAUDE.md's three-states requirement while the Server Component
// in page.tsx resolves fetchCurrentUser()/fetchProfile(). There's no
// client-side spinner to write: Server Components resolve before any HTML
// streams to the client, so this is a static skeleton shown during that gap.
const OnboardingLoading = () => (
  <div className="onb-shell">
    <aside className="onb-rail" aria-hidden="true">
      <div style={{ height: 24, width: 100, borderRadius: 6, background: 'var(--glass)' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ height: 52, borderRadius: 16, background: 'var(--glass-soft)' }} />
        ))}
      </div>
    </aside>
    <main className="onb-main" aria-hidden="true">
      <div style={{ height: 14, width: 90, borderRadius: 4, background: 'var(--glass)', marginBottom: 18 }} />
      <div style={{ height: 44, width: 360, borderRadius: 8, background: 'var(--glass)', marginBottom: 32 }} />
      <div style={{ height: 200, maxWidth: 480, borderRadius: 16, background: 'var(--glass-soft)' }} />
    </main>
  </div>
);

export default OnboardingLoading;
