import { DESTINATIONS } from '../data/destinations';
import type { SavedTrip, SavedTripRecord } from '../types/trip';
import { bannerSummary } from './safety';
import { formatDateRange, toIsoDate, tripDays } from './date';
import { deriveItinerary } from './itinerary';

export function toSavedTripCard(
  record: SavedTripRecord,
  now: Date = new Date(),
): SavedTrip {
  const { startDate, endDate } = record.answers;
  if (startDate === null || endDate === null) {
    throw new Error('Saved trip is missing its dates.');
  }
  const names = record.answers.places.map(
    (id) => DESTINATIONS.find((destination) => destination.id === id)?.name ?? id,
  );
  const plan = deriveItinerary(record.answers, toIsoDate(now));
  const safety =
    plan === null
      ? 'nodata'
      : bannerSummary(plan.stops).state;

  return {
    id: record.id,
    places: names.join(' → '),
    dates: formatDateRange(startDate, endDate),
    days: tripDays(startDate, endDate),
    safety,
    photo: record.answers.places.includes('naran')
      ? 'saif-ul-malook'
      : 'hunza',
  };
}
