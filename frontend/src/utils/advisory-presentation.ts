import { DESTINATIONS } from '../data/destinations';
import type { TripSafety } from '../types/trip';
import type { AdvisoryStatus, DemoTrip } from '../services/demo-trips';
import { formatDateRange } from './date';

const DESTINATION_ID_ALIASES: Record<string, string> = {
  murree_galliyat: 'murree',
  neelum_valley: 'neelum',
};

export function destinationName(id: string): string {
  const frontendId = DESTINATION_ID_ALIASES[id] ?? id;
  return (
    DESTINATIONS.find((destination) => destination.id === frontendId)?.name ??
    id
  );
}

export function tripSafetyForStatus(status: AdvisoryStatus): TripSafety {
  if (status === 'caution') {
    return 'watch';
  }
  return status;
}

export function alertDestinations(trip: DemoTrip) {
  return Object.entries(trip.destination_statuses).filter(
    ([, assessment]) => assessment.status !== 'safe',
  );
}

export function tripDateRange(trip: DemoTrip): string {
  return formatDateRange(trip.start_date, trip.end_date);
}
