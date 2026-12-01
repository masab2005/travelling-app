// The date line under the Home greeting, in plain words:
// "Sunday, 29 November 2026". The weekday and month names are
// written out here instead of toLocaleDateString so the string is
// the same on every device and in tests, whatever the locale.
const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function todayLine(date: Date): string {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// The short date for the plan summary: "12 Dec 2026".
export function formatShortDate(iso: string): string {
  const date = parseIsoDate(iso);
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// The trip range for the plan summary: "12 Dec – 16 Dec 2026".
export function formatDateRange(startIso: string, endIso: string): string {
  return `${formatShortDate(startIso)} – ${formatShortDate(endIso)}`;
}

// Dates in the wizard are ISO strings (YYYY-MM-DD). They are
// built from local date parts, never toISOString, which is UTC
// and would shift the day for timezones west of Greenwich.
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// The calendar header: "December 2026".
export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

// 0 is Sunday, matching the calendar's first column.
export function firstWeekdayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

// Inclusive trip length: start and end days both count, so
// 12-16 Dec is 5 days and 12-18 Dec is 7 days, the same as the
// sample trips. UTC dates keep daylight-saving shifts out of it.
export function tripDays(startIso: string, endIso: string): number {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  const diff =
    Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
    Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  return Math.round(diff / 86_400_000) + 1;
}

// The ISO date a number of days after the given one, built from
// local date parts so the day never shifts with the timezone.
export function addDaysIso(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export type DateRangeSelection = {
  startDate: string | null;
  endDate: string | null;
};

// The tap rule for the calendar: the first tap sets the start,
// a second tap on or after the start sets the end, and a tap
// before the start moves the start to that date. Tapping again
// after a range is complete starts a new range.
export function nextRangeSelection(
  startDate: string | null,
  endDate: string | null,
  tappedIso: string,
): DateRangeSelection {
  if (startDate === null || endDate !== null) {
    return { startDate: tappedIso, endDate: null };
  }
  if (tappedIso >= startDate) {
    return { startDate, endDate: tappedIso };
  }
  return { startDate: tappedIso, endDate: null };
}
