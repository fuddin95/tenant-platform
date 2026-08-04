import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

/**
 * Five filler dots standing in for the trust-avatars row in the design.
 * The design hotlinks Unsplash headshots (design-files/icons.jsx PHOTOS) —
 * not appropriate for production. These are glass/gradient placeholders
 * built from the `--liq-*` design tokens instead (same tokens
 * components/tenant/DocumentTile.tsx already uses for its own placeholder
 * thumbnails), so nothing here depends on an external image host.
 */
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, var(--liq-1), var(--liq-2))',
  'linear-gradient(135deg, var(--liq-2), var(--liq-3))',
  'linear-gradient(135deg, var(--liq-3), var(--liq-4))',
  'linear-gradient(135deg, var(--liq-4), var(--liq-5))',
  'linear-gradient(135deg, var(--liq-5), var(--liq-1))',
];

/**
 * HeroView — the landing page's opening section. Scoped to what the
 * platform actually does at MVP: the design this was built from advertises
 * government-ID verification, a selfie liveness match, and "Verified
 * through Stripe Identity" — none of that exists (see CLAUDE.md "What Is
 * NOT in MVP"). The copy below only claims a document vault the tenant
 * owns, time-bound sharing, and one-tap revocation.
 */
export function HeroView() {
  return (
    <section className="hero">
      <div className="grain" aria-hidden />
      <div className="hero-inner">
        <div>
          <div className="eyebrow">
            <Icon name="Maple" size="xs" aria-hidden /> Built in Canada · Now in early access
          </div>
          <h1>
            The trusted way
            <br />
            to rent in <em>Canada.</em>
          </h1>
          <p className="hero-sub">
            Keyring is a private vault for your rental documents. Upload once, then share
            live, time-bound access — never copies — with landlords you choose.
          </p>
          <div className="hero-cta">
            <Link href="/auth/signin" className="btn btn-primary btn-lg">
              Create your vault <Icon name="Arrow" size="xs" aria-hidden />
            </Link>
            <Link href="#how-it-works" className="btn btn-ghost btn-lg">
              See how it works
            </Link>
          </div>
          <div className="hero-trust">
            <div className="hero-trust-avatars">
              {AVATAR_GRADIENTS.map((gradient, i) => (
                // Decorative placeholders standing in for real avatars — no
                // stable identity to key on, index is fine for a fixed list.
                // eslint-disable-next-line react/no-array-index-key
                <span key={i} className="av" style={{ backgroundImage: gradient }} aria-hidden />
              ))}
            </div>
            <span>2,400+ renters joined the waitlist this month</span>
          </div>
        </div>

        <div className="hero-visual">
          {/* Vault activity card */}
          <div className="hero-card hero-card-1 fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span className="pill pill-sage" style={{ padding: '5px 10px' }}>
                <Icon name="CheckBold" size="xs" aria-hidden /> Added
              </span>
              <span style={{ fontSize: 12, color: 'var(--fg-3)' }}>2 min ago</span>
            </div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22, marginBottom: 4 }}>
              Pay stub uploaded
            </div>
            <div style={{ fontSize: 13, color: 'var(--fg-2)', lineHeight: 1.5 }}>
              Stored in your vault, encrypted at rest. Nothing is shared until you grant
              access to a specific landlord.
            </div>
          </div>

          {/* Sharing card */}
          <div className="hero-card hero-card-2 fade-in" style={{ animationDelay: '120ms' }}>
            <div
              style={{
                fontSize: 12,
                color: 'var(--fg-3)',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: 12,
              }}
            >
              You shared with
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                className="access-card-avatar"
                style={{ background: AVATAR_GRADIENTS[1], width: 36, height: 36 }}
                aria-hidden
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>Sam Chen · 1224 Queen St W</div>
                <div style={{ fontSize: 12, color: 'var(--fg-3)' }}>Expires in 23h 12m</div>
              </div>
              <button type="button" className="btn btn-soft" style={{ padding: '8px 14px', fontSize: 12 }}>
                Revoke
              </button>
            </div>
            <div className="access-meter" style={{ marginTop: 14 }}>
              <span className="access-meter-bar" style={{ right: '12%', left: 0 }} />
            </div>
          </div>

          {/* Glass placeholder standing in for the design's Unsplash hero photo */}
          <div
            className="hero-photo fade-in"
            aria-hidden
            style={{
              background: 'linear-gradient(160deg, var(--liq-4), var(--liq-2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animationDelay: '200ms',
            }}
          >
            <Icon name="Vault" size="xl" className="text-white/70" aria-hidden />
          </div>
        </div>
      </div>
    </section>
  );
}
