import { describe, expect, it } from '@jest/globals';
import { formatPkr, perDayPkr } from '../budget';

describe('formatPkr', () => {
  it('adds thousands separators', () => {
    expect(formatPkr(12000)).toBe('12,000');
    expect(formatPkr(500000)).toBe('500,000');
    expect(formatPkr(1000)).toBe('1,000');
  });

  it('rounds to the nearest rupee', () => {
    expect(formatPkr(12499.6)).toBe('12,500');
    expect(formatPkr(12499.4)).toBe('12,499');
  });
});

describe('perDayPkr', () => {
  it('divides the total by the inclusive trip days', () => {
    // The user's own example: PKR 60,000 over 5 days.
    expect(perDayPkr(60000, '2026-12-12', '2026-12-16')).toBe(12000);
    expect(perDayPkr(500000, '2026-12-12', '2026-12-18')).toBe(71429);
  });

  it('rounds the per-day amount to the nearest rupee', () => {
    expect(perDayPkr(100000, '2026-12-12', '2026-12-18')).toBe(14286);
  });

  it('returns null when either date is missing', () => {
    expect(perDayPkr(60000, null, '2026-12-16')).toBeNull();
    expect(perDayPkr(60000, '2026-12-12', null)).toBeNull();
    expect(perDayPkr(60000, null, null)).toBeNull();
  });
});
