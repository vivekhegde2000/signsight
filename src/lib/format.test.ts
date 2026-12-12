import { describe, expect, it } from 'vitest';

import { formatDimensions, formatFileSize, formatRatio, formatRelativeTime } from './format';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Local time, so the calendar-date cases do not depend on the machine's time zone. */
const NOW = new Date(2026, 11, 5, 12, 0, 0).getTime();

describe('formatRelativeTime', () => {
  it.each([
    [0, 'now'],
    [59_000, 'now'],
    [MINUTE, '1 minute ago'],
    [59 * MINUTE, '59 minutes ago'],
    [HOUR, '1 hour ago'],
    [23 * HOUR, '23 hours ago'],
    [DAY, 'yesterday'],
    [6 * DAY, '6 days ago'],
  ])('describes %d ms ago as "%s"', (elapsed, expected) => {
    expect(formatRelativeTime(NOW - elapsed, NOW, 'en')).toBe(expected);
  });

  it('switches to a calendar date after a week', () => {
    expect(formatRelativeTime(NOW - 7 * DAY, NOW, 'en')).toBe('Nov 28');
  });

  it('adds the year for dates in another year', () => {
    const lastYear = new Date(2025, 2, 9, 12, 0, 0).getTime();
    expect(formatRelativeTime(lastYear, NOW, 'en')).toBe('Mar 9, 2025');
  });

  it('treats a timestamp slightly in the future (clock change) as now', () => {
    expect(formatRelativeTime(NOW + 5_000, NOW, 'en')).toBe('now');
  });

  it('follows the locale', () => {
    expect(formatRelativeTime(NOW - 2 * HOUR, NOW, 'hi')).toBe('2 घंटे पहले');
  });
});

describe('formatFileSize', () => {
  it.each([
    [0, '0 kB'],
    [1, '1 kB'],
    [840_000, '840 kB'],
    [999_999, '1,000 kB'],
    [1_800_000, '1.8 MB'],
    [12_400_000, '12 MB'],
  ])('formats %d bytes as "%s"', (bytes, expected) => {
    expect(formatFileSize(bytes, 'en')).toBe(expected);
  });
});

describe('formatDimensions', () => {
  it('groups digits for the locale', () => {
    expect(formatDimensions(4000, 3000, 'en')).toBe('4,000 × 3,000');
    expect(formatDimensions(640, 480, 'en')).toBe('640 × 480');
  });
});

describe('formatRatio', () => {
  it.each([
    [3.2, '3.2 : 1'],
    [4, '4 : 1'],
    [1, '1 : 1'],
    [16 / 3, '5.3 : 1'],
    [0.4, '1 : 2.5'],
    [1 / 3, '1 : 3'],
  ])('writes %d as %j, short side first as 1', (aspect, expected) => {
    expect(formatRatio(aspect, 'en').replaceAll(' ', ' ')).toBe(expected);
  });

  it('keeps the ratio on one line', () => {
    expect(formatRatio(3.2, 'en')).not.toContain(' ');
  });
});
