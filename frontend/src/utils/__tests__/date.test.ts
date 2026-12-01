import { describe, expect, it } from '@jest/globals';
import {
  addDaysIso,
  daysInMonth,
  firstWeekdayOfMonth,
  formatDateRange,
  formatShortDate,
  monthLabel,
  nextRangeSelection,
  parseIsoDate,
  toIsoDate,
  todayLine,
  tripDays,
} from '../date';

describe('todayLine', () => {
  it('writes the date in plain words', () => {
    // 29 November 2026 is a Sunday.
    expect(todayLine(new Date(2026, 10, 29))).toBe(
      'Sunday, 29 November 2026',
    );
  });

  it('uses the first day of a month', () => {
    // 1 January 2027 is a Friday.
    expect(todayLine(new Date(2027, 0, 1))).toBe('Friday, 1 January 2027');
  });
});

describe('toIsoDate and parseIsoDate', () => {
  it('writes a local date as YYYY-MM-DD', () => {
    expect(toIsoDate(new Date(2026, 10, 29))).toBe('2026-11-29');
    expect(toIsoDate(new Date(2027, 0, 1))).toBe('2027-01-01');
  });

  it('reads an ISO string back as the same local date', () => {
    expect(parseIsoDate('2026-12-12')).toEqual(new Date(2026, 11, 12));
  });
});

describe('monthLabel, daysInMonth and firstWeekdayOfMonth', () => {
  it('names the month and year', () => {
    expect(monthLabel(2026, 11)).toBe('December 2026');
  });

  it('counts the days in a month, including a leap February', () => {
    expect(daysInMonth(2026, 10)).toBe(30);
    expect(daysInMonth(2027, 1)).toBe(28);
    expect(daysInMonth(2028, 1)).toBe(29);
  });

  it('finds the weekday of the first day, 0 is Sunday', () => {
    // 1 November 2026 is a Sunday, 1 December 2026 a Tuesday.
    expect(firstWeekdayOfMonth(2026, 10)).toBe(0);
    expect(firstWeekdayOfMonth(2026, 11)).toBe(2);
  });
});

describe('tripDays', () => {
  it('counts inclusively, so 12-16 Dec is 5 days', () => {
    expect(tripDays('2026-12-12', '2026-12-16')).toBe(5);
  });

  it('matches the sample trips: 12-18 Dec is 7 days', () => {
    expect(tripDays('2026-12-12', '2026-12-18')).toBe(7);
  });

  it('counts across a month boundary and a single day', () => {
    expect(tripDays('2026-11-29', '2026-12-03')).toBe(5);
    expect(tripDays('2026-12-12', '2026-12-12')).toBe(1);
  });
});

describe('nextRangeSelection', () => {
  it('the first tap sets the start', () => {
    expect(nextRangeSelection(null, null, '2026-12-12')).toEqual({
      startDate: '2026-12-12',
      endDate: null,
    });
  });

  it('a second tap on or after the start sets the end', () => {
    expect(nextRangeSelection('2026-12-12', null, '2026-12-16')).toEqual({
      startDate: '2026-12-12',
      endDate: '2026-12-16',
    });
    expect(nextRangeSelection('2026-12-12', null, '2026-12-12')).toEqual({
      startDate: '2026-12-12',
      endDate: '2026-12-12',
    });
  });

  it('a tap before the start moves the start to that date', () => {
    expect(nextRangeSelection('2026-12-16', null, '2026-12-12')).toEqual({
      startDate: '2026-12-12',
      endDate: null,
    });
  });

  it('a tap after a complete range starts a new range', () => {
    expect(
      nextRangeSelection('2026-12-12', '2026-12-16', '2026-12-20'),
    ).toEqual({ startDate: '2026-12-20', endDate: null });
  });
});

describe('formatShortDate and formatDateRange', () => {
  it('writes a short date for the plan summary', () => {
    expect(formatShortDate('2026-12-12')).toBe('12 Dec 2026');
    expect(formatShortDate('2027-01-01')).toBe('1 Jan 2027');
  });

  it('writes a trip range with an en dash', () => {
    expect(formatDateRange('2026-12-12', '2026-12-16')).toBe(
      '12 Dec 2026 – 16 Dec 2026',
    );
  });
});

describe('addDaysIso', () => {
  it('adds days across a month boundary', () => {
    expect(addDaysIso('2026-11-29', 3)).toBe('2026-12-02');
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('adds zero days and returns the same date', () => {
    expect(addDaysIso('2026-12-12', 0)).toBe('2026-12-12');
  });
});
