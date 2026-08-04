// Pure date helpers for the share sheet. `expiresAt` throughout the sheet is
// a date-only string (YYYY-MM-DD) — that is the exact shape
// lib/actions/shareLink.ts's createShareLinkAction expects on the wire (it
// appends "T23:59:59Z" server-side and re-validates the result is in the
// future — Rule 8). These helpers only produce/read that shape; they never
// decide whether a date is valid, that is still the server action's job.

function toDateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Today + n days, as a YYYY-MM-DD string in the browser's local calendar
 * (same convention already used by components/tenant/GrantManager.tsx). */
export function addDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateOnly(d);
}

/** The earliest selectable date — access can never be open-ended (Rule 8),
 * so "today" is never offered as an expiry. */
export function minSelectableDate(): string {
  return addDaysFromToday(1);
}

/** Whole days between now and a YYYY-MM-DD date, floored at 1 for display. */
export function daysUntil(dateOnly: string, now: number = Date.now()): number {
  const target = new Date(`${dateOnly}T23:59:59Z`).getTime();
  return Math.max(1, Math.round((target - now) / (24 * 3_600_000)));
}

export function formatDuration(dateOnly: string, now: number = Date.now()): string {
  const days = daysUntil(dateOnly, now);
  return days === 1 ? '1 day' : `${days} days`;
}

const PREVIEW_FMT = new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' });

/** Human-readable expiry date for the confirm step. Deliberately date-only —
 * the backend stores end-of-day UTC, so a precise time would overstate what
 * is actually known. */
export function formatExpiryPreview(dateOnly: string): string {
  return PREVIEW_FMT.format(new Date(`${dateOnly}T23:59:59Z`));
}
