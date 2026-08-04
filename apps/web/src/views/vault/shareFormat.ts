// Pure formatting helpers for the "Active sharing" section of the vault.
// No I/O, no fetching — safe to unit test directly and safe to call from a
// Server Component. All inputs are real timestamps from the backend
// (GrantSummary/ShareLinkSummary); nothing here invents a fact.

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export type ExpiryMeter = {
  /** 0-1, fraction of the granted window still remaining. */
  readonly pct: number;
  readonly label: string;
};

/**
 * Computes how much of a grant/share's time window remains, for the
 * access-meter bar and its label. `pct` is remaining-time / total-window —
 * matches the design's `access-meter-bar { right: (1 - pct) * 100% }`,
 * which fills the bar from the left as `pct` shrinks toward 0.
 */
export function computeExpiryMeter(
  createdAt: string,
  expiresAt: string,
  now: number = Date.now(),
): ExpiryMeter {
  const start = new Date(createdAt).getTime();
  const end = new Date(expiresAt).getTime();
  const total = Math.max(end - start, 1);
  const remaining = Math.max(end - now, 0);
  const pct = Math.min(1, Math.max(0, remaining / total));
  return { pct, label: formatRemaining(remaining) };
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Expired';
  if (ms < HOUR_MS) {
    const mins = Math.max(1, Math.floor(ms / 60_000));
    return `Expires in ${mins} minute${mins === 1 ? '' : 's'}`;
  }
  if (ms < DAY_MS) {
    const hours = Math.floor(ms / HOUR_MS);
    const mins = Math.floor((ms % HOUR_MS) / 60_000);
    return `Expires in ${hours}h ${mins}m`;
  }
  const days = Math.round(ms / DAY_MS);
  return `Expires in ${days} day${days === 1 ? '' : 's'}`;
}

/** True when an ACTIVE share's remaining window is 24h or less — a plain
 * arithmetic fact about the real `expiresAt`, not a prediction. */
export function isExpiringSoon(expiresAt: string, now: number = Date.now()): boolean {
  const remaining = new Date(expiresAt).getTime() - now;
  return remaining > 0 && remaining <= DAY_MS;
}
