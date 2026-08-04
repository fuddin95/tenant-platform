import React from 'react';

type IconName =
  // Pre-existing set
  | 'Home'
  | 'Building'
  | 'User'
  | 'Users'
  | 'FileText'
  | 'Upload'
  | 'Check'
  | 'X'
  | 'Clock'
  | 'ChevronRight'
  | 'ChevronDown'
  | 'Copy'
  | 'Eye'
  | 'Shield'
  | 'AlertTriangle'
  // Added for the Keyring designs (design-files/icons.jsx)
  | 'Logo'
  | 'CheckBold'
  | 'Arrow'
  | 'ArrowLeft'
  | 'Lock'
  | 'Doc'
  | 'Camera'
  | 'Plus'
  | 'Vault'
  | 'Share'
  | 'Activity'
  | 'Settings'
  | 'Help'
  | 'Eraser'
  | 'Maple';

/**
 * `xs` and `xl` exist because the designs lean on 11–14px inline glyphs inside
 * pills and on the 40px success mark. Sizes stay a closed set rather than a
 * free number so icon metrics cannot drift per call site.
 */
type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface IconProps {
  readonly name: IconName;
  readonly size?: IconSize;
  readonly className?: string;
  readonly 'aria-label'?: string;
  readonly 'aria-hidden'?: boolean;
}

const SIZE_PX: Record<IconSize, number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 40,
};

/**
 * Per-glyph stroke overrides. The design file tunes weight per icon so that
 * hairline glyphs (Doc, Vault) and emphatic ones (Check, Arrow) read at the
 * same optical density; a single global 1.5 makes the checks look weak.
 */
const STROKE_WIDTH: Partial<Record<IconName, number>> = {
  Logo: 1.6,
  Shield: 1.6,
  Check: 2,
  CheckBold: 2.4,
  Arrow: 1.7,
  ArrowLeft: 1.7,
  Lock: 1.6,
  Eye: 1.6,
  Camera: 1.6,
  Upload: 1.6,
  Plus: 1.7,
  Eraser: 1.6,
  Clock: 1.6,
};

/** Maple is a solid mark, not a stroked one — it opts out of the stroke pipeline. */
const FILLED: ReadonlySet<IconName> = new Set<IconName>(['Maple']);

const SVG_PATHS: Record<IconName, React.ReactElement> = {
  Home: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
    />
  ),
  Building: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"
    />
  ),
  User: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
    />
  ),
  Users: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
    />
  ),
  FileText: (
    <>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
      />
    </>
  ),
  Upload: (
    <>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
      />
    </>
  ),
  Check: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m4.5 12.75 6 6 9-13.5"
    />
  ),
  X: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 18 18 6M6 6l12 12"
    />
  ),
  Clock: (
    <>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    </>
  ),
  ChevronRight: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m8.25 4.5 7.5 7.5-7.5 7.5"
    />
  ),
  ChevronDown: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m19.5 8.25-7.5 7.5-7.5-7.5"
    />
  ),
  Copy: (
    <>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75"
      />
    </>
  ),
  Eye: (
    <>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
      />
    </>
  ),
  Shield: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"
    />
  ),
  AlertTriangle: (
    <>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
      />
    </>
  ),

  /* ── Keyring design set — transcribed from design-files/icons.jsx ───────── */

  Logo: (
    <>
      <circle cx="9" cy="12" r="5" />
      <path d="M14 12h7" />
      <path d="M18 12v3.5" />
      <path d="M21 12v2" />
      <circle cx="9" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  CheckBold: <path d="M5 12.5l4 4 10-10" />,
  Arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  ArrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  Lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  Doc: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </>
  ),
  Camera: (
    <>
      <path d="M3 7h3l2-3h8l2 3h3v12H3z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  Plus: <path d="M12 5v14M5 12h14" />,
  Vault: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="11" cy="12" r="3" />
      <path d="M16 12h2" />
    </>
  ),
  Share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.2 10.8L15.8 7.2M8.2 13.2L15.8 16.8" />
    </>
  ),
  Activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  Settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1.2l2.1-1.6-2-3.5-2.5.8a7 7 0 0 0-2.1-1.2L14 3h-4l-.4 2.3a7 7 0 0 0-2.1 1.2l-2.5-.8-2 3.5L5.1 10.8A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2.1 1.6 2 3.5 2.5-.8c.6.5 1.3.9 2.1 1.2L10 21h4l.4-2.3c.8-.3 1.5-.7 2.1-1.2l2.5.8 2-3.5-2.1-1.6c.1-.4.1-.8.1-1.2z" />
    </>
  ),
  Help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-1 .4-1.5 1-1.5 2" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" />
    </>
  ),
  Eraser: (
    <>
      <path d="M3 16l8-8 7 7-5 5H6z" />
      <path d="M21 21H8" />
    </>
  ),
  Maple: (
    <path d="M12 2l1.5 4.5L18 5l-2 4.5 5 1.5-3.5 2.5L20 18l-4.5-.8L14 22l-2-3-2 3-1.5-4.8L4 18l1.5-4.5L2 11l5-1.5L5 5l4.5 1.5z" />
  ),
};

export function Icon({
  name,
  size = 'md',
  className,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
}: IconProps): React.ReactElement {
  const px = SIZE_PX[size];
  const resolvedAriaHidden = ariaLabel === undefined ? true : ariaHidden;
  const filled = FILLED.has(name);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? undefined : 'currentColor'}
      strokeWidth={filled ? undefined : (STROKE_WIDTH[name] ?? 1.5)}
      strokeLinecap={filled ? undefined : 'round'}
      strokeLinejoin={filled ? undefined : 'round'}
      width={px}
      height={px}
      aria-label={ariaLabel}
      aria-hidden={resolvedAriaHidden}
      className={className}
    >
      {SVG_PATHS[name]}
    </svg>
  );
}
