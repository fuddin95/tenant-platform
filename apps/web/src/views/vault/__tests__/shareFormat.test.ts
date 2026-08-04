import { computeExpiryMeter, isExpiringSoon } from '../shareFormat';

describe('computeExpiryMeter', () => {
  it('returns pct=1 and no time elapsed at the moment of creation', () => {
    const createdAt = '2026-01-01T00:00:00.000Z';
    const expiresAt = '2026-01-08T00:00:00.000Z'; // 7 days later
    const now = new Date('2026-01-01T00:00:00.000Z').getTime();

    const result = computeExpiryMeter(createdAt, expiresAt, now);

    expect(result.pct).toBe(1);
  });

  it('returns pct=0 and "Expired" once past expiresAt', () => {
    const createdAt = '2026-01-01T00:00:00.000Z';
    const expiresAt = '2026-01-08T00:00:00.000Z';
    const now = new Date('2026-01-09T00:00:00.000Z').getTime();

    const result = computeExpiryMeter(createdAt, expiresAt, now);

    expect(result.pct).toBe(0);
    expect(result.label).toBe('Expired');
  });

  it('computes the fraction of the window remaining at the midpoint', () => {
    const createdAt = '2026-01-01T00:00:00.000Z';
    const expiresAt = '2026-01-08T00:00:00.000Z'; // 7-day window
    const now = new Date('2026-01-04T12:00:00.000Z').getTime(); // 3.5 days in, 3.5 remaining

    const result = computeExpiryMeter(createdAt, expiresAt, now);

    expect(result.pct).toBeCloseTo(0.5, 1);
    expect(result.label).toMatch(/Expires in \d+ days?/);
  });

  it('formats sub-hour remaining time in minutes', () => {
    const createdAt = '2026-01-01T00:00:00.000Z';
    const expiresAt = '2026-01-01T01:00:00.000Z';
    const now = new Date('2026-01-01T00:45:00.000Z').getTime(); // 15 min left

    const result = computeExpiryMeter(createdAt, expiresAt, now);

    expect(result.label).toBe('Expires in 15 minutes');
  });

  it('formats sub-day remaining time in hours and minutes', () => {
    const createdAt = '2026-01-01T00:00:00.000Z';
    const expiresAt = '2026-01-02T00:00:00.000Z';
    const now = new Date('2026-01-01T10:37:00.000Z').getTime(); // 13h23m left

    const result = computeExpiryMeter(createdAt, expiresAt, now);

    expect(result.label).toBe('Expires in 13h 23m');
  });
});

describe('isExpiringSoon', () => {
  it('is true when 24 hours or less remain', () => {
    const now = new Date('2026-01-01T00:00:00.000Z').getTime();
    const expiresAt = '2026-01-01T20:00:00.000Z'; // 20h remaining

    expect(isExpiringSoon(expiresAt, now)).toBe(true);
  });

  it('is false when more than 24 hours remain', () => {
    const now = new Date('2026-01-01T00:00:00.000Z').getTime();
    const expiresAt = '2026-01-05T00:00:00.000Z'; // 4 days remaining

    expect(isExpiringSoon(expiresAt, now)).toBe(false);
  });

  it('is false once expired', () => {
    const now = new Date('2026-01-05T00:00:00.000Z').getTime();
    const expiresAt = '2026-01-01T00:00:00.000Z';

    expect(isExpiringSoon(expiresAt, now)).toBe(false);
  });
});
