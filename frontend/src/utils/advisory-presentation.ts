import { DESTINATIONS } from '../data/destinations';
import type { TripSafety } from '../types/trip';
import type { AdvisoryStatus, DemoTrip } from '../services/demo-trips';
import { formatDateRange } from './date';

export type PresentedAdvisoryStatus = AdvisoryStatus | 'unavailable';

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
  if (status === 'caution') return 'watch';
  return status;
}

function hasClassEvidence(
  assessment: DemoTrip['destination_statuses'][string],
  status: AdvisoryStatus,
): boolean {
  const expectedLabel = status === 'alert' ? 2 : status === 'caution' ? 1 : null;
  return (
    expectedLabel !== null &&
    assessment.status === status &&
    assessment.evidence.some((evidence) => evidence.predicted_label === expectedLabel)
  );
}

// Only present Class 1 / Class 2 when the backend supplies matching model
// evidence. An empty successful result is not a model classification or a
// safety clearance; it is excluded from the demo prediction list.
export function presentedTripStatus(trip: DemoTrip): PresentedAdvisoryStatus {
  if (
    trip.status === 'alert' &&
    Object.values(trip.destination_statuses).some((assessment) =>
      hasClassEvidence(assessment, 'alert'),
    )
  ) {
    return 'alert';
  }
  if (
    trip.status === 'caution' &&
    Object.values(trip.destination_statuses).some((assessment) =>
      hasClassEvidence(assessment, 'caution'),
    )
  ) {
    return 'caution';
  }
  return 'unavailable';
}

export function alertDestinations(trip: DemoTrip) {
  return Object.entries(trip.destination_statuses).filter(
    ([, assessment]) =>
      hasClassEvidence(assessment, assessment.status),
  );
}

export function tripDateRange(trip: DemoTrip): string {
  return formatDateRange(trip.start_date, trip.end_date);
}
