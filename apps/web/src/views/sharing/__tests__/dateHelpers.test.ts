import { addDaysFromToday, daysUntil, formatDuration, formatExpiryPreview, minSelectableDate } from '../dateHelpers';

describe('addDaysFromToday', () => {
  it('returns a YYYY-MM-DD string', () => {
    expect(addDaysFromToday(7)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('returns a later date for a larger offset', () => {
    const soon = addDaysFromToday(1);
    const later = addDaysFromToday(30);
    expect(new Date(later).getTime()).toBeGreaterThan(new Date(soon).getTime());
  });
});

describe('minSelectableDate', () => {
  it('is never today — access cannot be open-ended (Rule 8)', () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(minSelectableDate()).not.toBe(today);
  });

  it('equals addDaysFromToday(1)', () => {
    expect(minSelectableDate()).toBe(addDaysFromToday(1));
  });
});

describe('daysUntil', () => {
  const now = new Date('2026-01-01T12:00:00.000Z').getTime();

  it('rounds to the nearest whole day', () => {
    expect(daysUntil('2026-01-08', now)).toBe(7);
  });

  it('never returns less than 1', () => {
    expect(daysUntil('2026-01-01', now)).toBeGreaterThanOrEqual(1);
  });
});

describe('formatDuration', () => {
  const now = new Date('2026-01-01T12:00:00.000Z').getTime();

  it('pluralizes correctly', () => {
    expect(formatDuration('2026-01-08', now)).toBe('7 days');
  });

  it('uses singular for exactly one day', () => {
    expect(formatDuration('2026-01-02', now)).toBe('1 day');
  });
});

describe('formatExpiryPreview', () => {
  it('formats a date-only string as a human-readable date', () => {
    const label = formatExpiryPreview('2026-04-25');
    expect(label).toContain('2026');
    expect(label).toMatch(/Apr/);
  });
});
