import Link from 'next/link';
import type { PublicProperty } from '@/types/codecs';
import { Icon } from '@/components/ui/Icon';
import { PinIcon, BedIcon } from './PropertyIcons';
import { DOCUMENT_TYPE_LABELS } from './documentLabels';

export type PropertyDetailCardProps = {
  readonly property: PublicProperty;
  readonly applySlug: string;
};

const rentFormatter = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });

/**
 * The public listing detail — what a prospective tenant (and the listing
 * landlord, previewing their own listing) sees at /apply/[slug]. Presentational
 * only, a pure function of `property` (Layer 1).
 *
 * Every non-ACTIVE property already 404s before this ever renders — see
 * apps/backend property.repository.ts `findBySlug` (returns null unless
 * `status === 'ACTIVE'`) and property.service.ts `getBySlug` (turns null into
 * NotFoundError). PublicPropertyCodec has no `status` field on the wire, so
 * there is no non-ACTIVE state for this component to gate an Apply button
 * against — reaching this component at all already means the listing is
 * live and accepting applications.
 *
 * Facts only (Constitution Rule 5): this shows exactly what
 * `fetchPublicPropertyByApplySlug` returns — address, city, rent, bedrooms,
 * landlord name, required documents. The reference design
 * (design-files/landlord-properties.jsx PropertyDetail) also shows photos,
 * square footage, bathrooms, amenities, an available-from date, a map, and a
 * "38 people viewing this week" counter — none of that exists on the
 * `Property` schema or this endpoint, so it is left out rather than invented.
 */
export default function PropertyDetailCard({ property, applySlug }: PropertyDetailCardProps) {
  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '20px 4px 60px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 28, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13, color: 'var(--fg-2)', marginBottom: 10 }}>
            <PinIcon size={13} /> {property.city}
          </div>
          <h1 className="serif" style={{ fontSize: 40, lineHeight: 1.08, margin: '0 0 14px' }}>
            {property.address}
          </h1>
          <div
            style={{
              display: 'flex',
              gap: 24,
              fontSize: 14,
              color: 'var(--fg-2)',
              paddingBottom: 20,
              borderBottom: '1px solid var(--glass-border)',
              marginBottom: 24,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <BedIcon size={15} /> <b style={{ color: 'var(--fg-1)', fontWeight: 500 }}>{property.bedrooms}</b>{' '}
              {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
            </span>
          </div>

          <div className="card" style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 24 }}>
            <span
              aria-hidden="true"
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                flex: '0 0 auto',
                background: 'var(--glass-strong)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--glass-border)',
              }}
            >
              <Icon name="User" size="sm" />
            </span>
            <div>
              <div style={{ fontSize: 11, color: 'var(--fg-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Listed by
              </div>
              <div style={{ fontSize: 15, fontWeight: 500 }}>{property.landlordName}</div>
            </div>
          </div>

          {property.requiredDocs.length > 0 && (
            <div className="card">
              <h3 className="serif" style={{ fontSize: 20, margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon name="Shield" size="sm" /> Who&apos;s applying
              </h3>
              <p style={{ fontSize: 13.5, color: 'var(--fg-2)', margin: '0 0 14px', lineHeight: 1.55 }}>
                This listing asks applicants to share the following documents through their
                Keyring profile.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {property.requiredDocs.map((doc) => (
                  <span key={doc} className="pill">
                    <Icon name="Check" size="xs" aria-hidden /> {DOCUMENT_TYPE_LABELS[doc]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside style={{ position: 'sticky', top: 100 }}>
          <div className="card">
            <div style={{ marginBottom: 6 }}>
              <span className="serif" style={{ fontSize: 32 }}>
                {rentFormatter.format(property.rent)}
              </span>
              <span style={{ fontSize: 13, color: 'var(--fg-3)' }}> / month</span>
            </div>

            <Link href={`/apply/${applySlug}/submit`} className="btn btn-primary btn-lg btn-block" style={{ marginTop: 12 }}>
              Apply with Keyring <Icon name="Arrow" size="sm" aria-hidden />
            </Link>

            <div
              style={{
                marginTop: 16,
                padding: '14px 16px',
                background: 'var(--glass-soft)',
                border: '1px solid var(--glass-border)',
                borderRadius: 12,
                fontSize: 12.5,
                color: 'var(--fg-2)',
                lineHeight: 1.5,
                display: 'flex',
                gap: 10,
              }}
            >
              <Icon name="Shield" size="sm" aria-hidden />
              <div>
                <b style={{ color: 'var(--fg-1)', fontWeight: 500 }}>One-click apply.</b> Your profile is
                shared with live, time-bound access. Nothing leaves your vault as a file.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
