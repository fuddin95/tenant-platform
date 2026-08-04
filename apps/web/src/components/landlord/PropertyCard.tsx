import Link from 'next/link';
import type { PropertyWithCount } from '@/types/codecs';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { BedIcon, PinIcon } from './PropertyIcons';

export type PropertyCardProps = {
  readonly property: PropertyWithCount;
};

// PropertyStatus ('ACTIVE' | 'FILLED' | 'INACTIVE') has no dedicated Badge
// helper in components/ui/Badge.tsx (that file only ships AccessGrant/
// Application/Document status helpers, and is out of scope to extend here —
// see apps/web/src/components/ui/**). Badge itself is reused directly instead
// of building a competing pill.
const STATUS_VARIANT: Record<PropertyWithCount['status'], BadgeVariant> = {
  ACTIVE: 'success',
  FILLED: 'neutral',
  INACTIVE: 'warning',
};

const STATUS_LABEL: Record<PropertyWithCount['status'], string> = {
  ACTIVE: 'Listed',
  FILLED: 'Filled',
  INACTIVE: 'Inactive',
};

const rentFormatter = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  maximumFractionDigits: 0,
});

/**
 * A single property in the landlord's portfolio grid. Links through to the
 * public apply page (`/apply/[slug]`) — the same page a prospective tenant
 * sees — so a landlord can preview their own live listing. Presentational
 * only: no data fetching, no server actions (Layer 1 of the four-layer
 * architecture, docs/FRONTEND_ENGINEERING.md).
 */
export default function PropertyCard({ property }: PropertyCardProps) {
  return (
    <Link
      href={`/apply/${property.applySlug}`}
      className="doc-tile"
      style={{ textDecoration: 'none', color: 'inherit' }}
      aria-label={`${property.address}, ${property.city} — ${STATUS_LABEL[property.status]}`}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div
            className="serif"
            style={{ fontSize: 18, lineHeight: 1.2, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {property.address}
            {property.unitNumber ? `, ${property.unitNumber}` : ''}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--fg-3)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <PinIcon size={11} /> {property.city}
          </div>
        </div>
        <Badge variant={STATUS_VARIANT[property.status]}>{STATUS_LABEL[property.status]}</Badge>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: 4 }}>
        <div>
          <span className="serif" style={{ fontSize: 22 }}>
            {rentFormatter.format(property.rent)}
          </span>
          <span style={{ fontSize: 12.5, color: 'var(--fg-3)' }}> /mo</span>
        </div>
        <span style={{ fontSize: 12.5, color: 'var(--fg-2)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <BedIcon size={12} /> {property.bedrooms} {property.bedrooms === 1 ? 'bed' : 'beds'}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 10,
          borderTop: '1px solid var(--glass-border)',
          fontSize: 12.5,
          color: 'var(--fg-3)',
        }}
      >
        <span>
          {property.applicationCount} {property.applicationCount === 1 ? 'applicant' : 'applicants'}
        </span>
        <span>{property.requiredDocs.length} docs required</span>
      </div>
    </Link>
  );
}
