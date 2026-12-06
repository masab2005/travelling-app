// Budget math for setup step 5: the per-day line under the
// editable total-budget field. The line divides the total by the trip
// days from step 2 (inclusive, from tripDays) and rounds to the
// nearest rupee. When either date is missing the length cannot
// be worked out, so the line has no value instead of a crash:
// the screen hides it. In the wizard flow the dates are always
// set before step 5, so this only guards a component used on
// its own. Thousands separators use toLocaleString('en-US'),
// the same as the destination cards.
import { tripDays } from './date';

export function formatPkr(amountPkr: number): string {
  return Math.round(amountPkr).toLocaleString('en-US');
}

// Returns null when either date is missing (or the range is
// empty), so the caller hides the per-day line instead of
// showing a wrong number.
export function perDayPkr(
  budgetPkr: number,
  startDate: string | null,
  endDate: string | null,
): number | null {
  if (startDate === null || endDate === null) {
    return null;
  }
  const days = tripDays(startDate, endDate);
  if (days <= 0) {
    return null;
  }
  return Math.round(budgetPkr / days);
}
