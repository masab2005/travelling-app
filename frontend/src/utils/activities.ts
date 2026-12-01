// Activities for a stop, from the bundled attractions in
// src/data/activities.ts. A stop shows the activities matching
// the user's interests first, so the stop detail screen reflects
// what the user said they enjoy.
import { ACTIVITIES } from '../data/activities';
import type { Activity } from '../data/activities';
import { formatPkr } from './budget';

// How many activities a stop detail screen shows at most.
export const MAX_STOP_ACTIVITIES = 3;

// Activities for a stop: the ones matching the user's interests
// first (most matching tags first), then the rest of the
// location's list, so a stop always has something to do even
// when no activity at that place carries the picked tags. Food
// is only tagged in Swat and Murree in the dataset, so a food
// lover in Hunza honestly gets the other activities instead.
export function activitiesForStop(
  locationId: Activity['locationId'],
  interests: readonly string[],
): Activity[] {
  const atLocation = ACTIVITIES.filter(
    (activity) => activity.locationId === locationId,
  );
  const matching = atLocation.filter((activity) =>
    activity.tags.some((tag) => interests.includes(tag)),
  );
  const rest = atLocation.filter(
    (activity) => !matching.includes(activity),
  );
  const byMatchCount = (a: Activity, b: Activity): number => {
    const aMatches = a.tags.filter((tag) => interests.includes(tag)).length;
    const bMatches = b.tags.filter((tag) => interests.includes(tag)).length;
    return bMatches - aMatches || a.name.localeCompare(b.name);
  };
  return [...matching.sort(byMatchCount), ...rest]
    .slice(0, MAX_STOP_ACTIVITIES);
}

// "1 day" means the activity fills a whole day, per the spec
// section 6; it is shown as words, never parsed as a number.
// Ranges read as ranges. An empty value shows no hours at all.
export function activityHoursLabel(activity: Activity): string | null {
  const hours = activity.visitHours.trim();
  if (hours === '') {
    return null;
  }
  if (hours === '1 day') {
    return 'Full day';
  }
  return `${hours.replace('-', '–')} hr`;
}

// A blank fee means "not listed", never "free". 0 to 0 is free.
export function activityFeeLabel(activity: Activity): string {
  if (activity.feeLowPkr === null || activity.feeHighPkr === null) {
    return 'Fee not listed';
  }
  if (activity.feeLowPkr === 0 && activity.feeHighPkr === 0) {
    return 'Free';
  }
  if (activity.feeLowPkr === activity.feeHighPkr) {
    return `PKR ${formatPkr(activity.feeLowPkr)}`;
  }
  return `PKR ${formatPkr(activity.feeLowPkr)}–${formatPkr(activity.feeHighPkr)}`;
}
