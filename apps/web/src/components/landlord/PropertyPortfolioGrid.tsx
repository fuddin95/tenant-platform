'use client'; // needed for the filter pill's click state — the grid itself renders

import { useState } from 'react';
import Link from 'next/link';
import type { PropertyWithCount, PropertyStatus } from '@/types/codecs';
import { Icon } from '@/components/ui/Icon';
import PropertyCard from './PropertyCard';

export type PropertyPortfolioGridProps = {
  readonly properties: readonly PropertyWithCount[];
};

type FilterKey = 'ALL' | PropertyStatus;

const FILTERS: ReadonlyArray<{ readonly key: FilterKey; readonly label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Listed' },
  { key: 'FILLED', label: 'Filled' },
  { key: 'INACTIVE', label: 'Inactive' },
];

const countFor = (properties: readonly PropertyWithCount[], key: FilterKey): number =>
  key === 'ALL' ? properties.length : properties.filter((p) => p.status === key).length;

/**
 * Filterable grid of the landlord's properties, plus a trailing "add
 * property" tile. Filtering is pure client-side state over the already-
 * fetched list (no data fetching here — PropertiesContainer owns that), so
 * this stays a component rather than a container per docs/FRONTEND_ENGINEERING.md.
 */
export default function PropertyPortfolioGrid({ properties }: PropertyPortfolioGridProps) {
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const filtered = filter === 'ALL' ? properties : properties.filter((p) => p.status === filter);

  if (properties.length === 0) {
    return (
      <div className="access-card empty" style={{ minHeight: 220 }}>
        <span
          style={{
            width: 48,
            height: 48,
            borderRadius: 999,
            background: 'var(--glass-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid var(--glass-border)',
          }}
        >
          <Icon name="Building" size="md" />
        </span>
        <div className="serif" style={{ fontSize: 20 }}>
          No properties yet
        </div>
        <div style={{ fontSize: 13, color: 'var(--fg-3)', maxWidth: 260 }}>
          List your first property to start receiving applications.
        </div>
        <Link href="/properties/new" className="btn btn-primary" style={{ marginTop: 4 }}>
          <Icon name="Plus" size="sm" aria-hidden /> List a property
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div role="group" aria-label="Filter properties by status" style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className="pill"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            style={{
              cursor: 'pointer',
              fontSize: 13,
              padding: '8px 14px',
              background: filter === f.key ? 'var(--glass-strong)' : 'var(--glass)',
              color: filter === f.key ? 'var(--fg-1)' : 'var(--fg-2)',
            }}
          >
            {f.label}
            <span style={{ marginLeft: 6, color: 'var(--fg-3)', fontSize: 11.5 }}>{countFor(properties, f.key)}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p style={{ fontSize: 14, color: 'var(--fg-3)' }}>No properties match this filter.</p>
      ) : (
        <div className="vault-cards">
          {filtered.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
          <Link href="/properties/new" className="access-card empty" style={{ minHeight: 200, textDecoration: 'none', color: 'inherit' }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 999,
                background: 'var(--glass-strong)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--glass-border)',
              }}
            >
              <Icon name="Plus" size="sm" aria-hidden />
            </span>
            <div className="serif" style={{ fontSize: 18 }}>
              List a new property
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
