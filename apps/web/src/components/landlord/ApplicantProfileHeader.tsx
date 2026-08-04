import type { ApplicationStatus } from '@rental-trust/types';
import { ApplicationStatusBadge } from '@/components/ui/Badge';
import { PinIcon } from './PropertyIcons';

export type ApplicantProfileHeaderProps = {
  readonly tenantName: string;
  readonly propertyAddress: string;
  readonly propertyCity: string;
  readonly submittedAt: string;
  readonly status: ApplicationStatus | undefined;
};

const dateFormatter = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });

const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || '?';

/**
 * Applicant identity header for the landlord's applicant screen, styled with
 * `.lv-profile`. No avatar photo exists on Tenant/Application — the
 * reference design (design-files/share.jsx) hotlinks an Unsplash headshot,
 * which production code must not do (see ticket notes), so this renders a
 * token-built initials mark instead of a placeholder image.
 */
export default function ApplicantProfileHeader({
  tenantName,
  propertyAddress,
  propertyCity,
  submittedAt,
  status,
}: ApplicantProfileHeaderProps) {
  return (
    <div className="lv-profile">
      <div
        className="lv-profile-photo"
        aria-hidden="true"
        style={{
          background: 'linear-gradient(135deg, var(--color-sage), var(--color-sage-dark))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontFamily: 'var(--font-serif)',
          fontSize: 34,
        }}
      >
        {initialsOf(tenantName)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {status && (
          <div style={{ marginBottom: 10 }}>
            <ApplicationStatusBadge status={status} />
          </div>
        )}
        <h1 className="serif" style={{ fontSize: 40, lineHeight: 1.05, margin: '0 0 8px' }}>
          {tenantName}
        </h1>
        <p style={{ color: 'var(--fg-2)', fontSize: 15, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <PinIcon size={13} /> Applied for {propertyAddress}, {propertyCity} · Submitted{' '}
          {dateFormatter.format(new Date(submittedAt))}
        </p>
      </div>
    </div>
  );
}
