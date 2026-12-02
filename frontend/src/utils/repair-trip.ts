import { ACTIVITIES } from '../data/activities';
import { DESTINATIONS } from '../data/destinations';
import { findDistance } from '../data/distances';
import type { DemoTrip } from '../services/demo-trips';
import type { DestinationId, TripSetupAnswers } from '../types/trip-setup';
import { addDaysIso, tripDays } from './date';

const API_DESTINATION_ID: Record<DestinationId, string> = {
  hunza: 'hunza',
  skardu: 'skardu',
  gilgit: 'gilgit',
  naran: 'naran',
  swat: 'swat',
  murree: 'murree_galliyat',
  chitral: 'chitral',
  dir: 'dir',
  neelum: 'neelum_valley',
};

export type RepairChange = {
  from: DestinationId;
  to: DestinationId;
};

export type RepairDateShift = {
  fromStartDate: string;
  fromEndDate: string;
  toStartDate: string;
  toEndDate: string;
  advisoryEndDate: string;
};

export type RepairSuggestion =
  | {
      kind: 'ready';
      answers: TripSetupAnswers;
      changes: RepairChange[];
      dateShift: RepairDateShift | null;
    }
  | { kind: 'not-needed' }
  | { kind: 'no-alternatives'; affectedPlaces: DestinationId[] };

function advisoryEndDate(trip: DemoTrip): string | null {
  const range = trip.advisory_hazard_date_range;
  const match = range?.match(/^(\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})$/);
  if (match === null || match === undefined) {
    return null;
  }
  const [startDate, endDate] = [match[1], match[2]];
  const parsedStart = new Date(`${startDate}T00:00:00.000Z`);
  const parsedEnd = new Date(`${endDate}T00:00:00.000Z`);
  return !Number.isNaN(parsedStart.getTime()) &&
    parsedStart.toISOString().slice(0, 10) === startDate &&
    !Number.isNaN(parsedEnd.getTime()) &&
    parsedEnd.toISOString().slice(0, 10) === endDate &&
    startDate <= endDate
    ? endDate
    : null;
}

function suggestDateShift(
  answers: TripSetupAnswers,
  trip: DemoTrip,
): RepairSuggestion | null {
  if (answers.startDate === null || answers.endDate === null) {
    return null;
  }
  const endDate = advisoryEndDate(trip);
  if (endDate === null) {
    return null;
  }

  const shiftedStartDate = addDaysIso(endDate, 1);
  const shiftedEndDate = addDaysIso(
    shiftedStartDate,
    tripDays(answers.startDate, answers.endDate) - 1,
  );
  return {
    kind: 'ready',
    answers: {
      ...answers,
      startDate: shiftedStartDate,
      endDate: shiftedEndDate,
    },
    changes: [],
    dateShift: {
      fromStartDate: answers.startDate,
      fromEndDate: answers.endDate,
      toStartDate: shiftedStartDate,
      toEndDate: shiftedEndDate,
      advisoryEndDate: endDate,
    },
  };
}

function isAffected(trip: DemoTrip, destinationId: DestinationId): boolean {
  return (
    trip.available_destination_statuses[API_DESTINATION_ID[destinationId]]
      ?.status !== 'safe'
  );
}

function distanceFromAffectedStops(
  candidate: DestinationId,
  affectedPlaces: readonly DestinationId[],
  answers: TripSetupAnswers,
): number {
  const distances = affectedPlaces
    .map((place) => findDistance(place, candidate)?.distanceKm)
    .filter((distance): distance is number => distance !== undefined);
  if (distances.length > 0) {
    return Math.min(...distances);
  }
  if (answers.city !== null) {
    return findDistance(answers.city, candidate)?.distanceKm ?? Number.MAX_SAFE_INTEGER;
  }
  return Number.MAX_SAFE_INTEGER;
}

function interestMatches(
  destinationId: DestinationId,
  interests: readonly string[],
): number {
  return ACTIVITIES.filter(
    (activity) =>
      activity.locationId === destinationId &&
      activity.tags.some((tag) => interests.includes(tag)),
  ).length;
}

export function suggestTripRepair(
  answers: TripSetupAnswers,
  trip: DemoTrip,
): RepairSuggestion {
  const affectedPlaces = answers.places.filter((place) =>
    isAffected(trip, place),
  );
  if (affectedPlaces.length === 0) {
    return { kind: 'not-needed' };
  }

  const existingPlaces = new Set(answers.places);
  const alternatives = DESTINATIONS.filter(
    (destination) =>
      !existingPlaces.has(destination.id) &&
      trip.available_destination_statuses[API_DESTINATION_ID[destination.id]]
        ?.status === 'safe',
  );
  alternatives.sort((left, right) => {
    if (answers.priority === 'cheap') {
      return (
        left.dailyCostLowPkr - right.dailyCostLowPkr ||
        distanceFromAffectedStops(left.id, affectedPlaces, answers) -
          distanceFromAffectedStops(right.id, affectedPlaces, answers)
      );
    }
    if (answers.priority === 'interests') {
      return (
        interestMatches(right.id, answers.interests) -
          interestMatches(left.id, answers.interests) ||
        distanceFromAffectedStops(left.id, affectedPlaces, answers) -
          distanceFromAffectedStops(right.id, affectedPlaces, answers)
      );
    }
    return (
      distanceFromAffectedStops(left.id, affectedPlaces, answers) -
        distanceFromAffectedStops(right.id, affectedPlaces, answers) ||
      left.dailyCostLowPkr - right.dailyCostLowPkr
    );
  });

  if (alternatives.length < affectedPlaces.length) {
    return (
      suggestDateShift(answers, trip) ?? {
        kind: 'no-alternatives',
        affectedPlaces,
      }
    );
  }

  const unusedAlternatives = [...alternatives];
  const changes = affectedPlaces.map((from) => {
    const replacement = unusedAlternatives.shift();
    if (replacement === undefined) {
      throw new Error('A replacement destination was not available.');
    }
    return { from, to: replacement.id };
  });
  const replacementByPlace = new Map(
    changes.map(({ from, to }) => [from, to]),
  );
  return {
    kind: 'ready',
    answers: {
      ...answers,
      places: answers.places.map(
        (place) => replacementByPlace.get(place) ?? place,
      ),
    },
    changes,
    dateShift: null,
  };
}
