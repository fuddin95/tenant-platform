import React from 'react';

// Small supplementary icon set for landlord property screens. `components/ui/Icon.tsx`
// (the shared icon set) has no Bed/Pin glyphs and is out of scope to edit for this
// ticket (apps/web/src/components/ui/** is owned by another concurrent agent) — the
// same pattern the reference designs use (design-files/landlord-properties.jsx
// defines its own `PropIcon` set locally rather than growing the shared Icon
// component). Kept intentionally tiny: only the glyphs these screens actually need.

type PropertyIconProps = {
  readonly size?: number;
  readonly className?: string;
};

export function BedIcon({ size = 14, className }: PropertyIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 18v-7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v7" />
      <path d="M3 14h18M3 20v-2M21 20v-2" />
      <circle cx="8" cy="11.5" r="1.6" />
    </svg>
  );
}

export function PinIcon({ size = 14, className }: PropertyIconProps): React.ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
