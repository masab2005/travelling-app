// Derives the day-by-day itinerary from the wizard answers.
// Pure functions, so the plan screen and the stop detail screen
// share one derivation and tests can check the math.
//
// Days split across the picked places as evenly as possible, with
// the extra days going to the earlier places: 5 days over 2
// places is 3 + 2. Nights are days minus one for the whole trip:
// every stop keeps its nights except the last, which loses one
// because the trip ends on its last day.
//
// Costs follow the planner rules spec section 1, per person:
// day cost = food + hotel share + car share. The hotel share is
// rooms x nightly price / travellers, with a double room holding
// 2 people. The car share uses the union of the car ranges across
// all visited locations, divided by the travellers, and the car
// is hired for every day including travel days. Entry fees are
// never in the totals: a blank fee means "not listed", never
// "free".
//
// Safety comes from src/utils/safety.ts over the mock advisories.
// Nothing here is invented: hotels, drive times, food, car and
// activities are all bundled from the dataset CSVs.
import { DAILY_COSTS } from '../data/daily-costs';
import { DESTINATIONS } from '../data/destinations';
import { findDistance } from '../data/distances';
import { findPlanHotel } from '../data/hotels';
import type { HotelBand } from '../data/hotels';
import { MOCK_ADVISORIES } from '../data/mock-advisories';
import type { TripSetupAnswers } from '../types/trip-setup';
import type {
  ItineraryPlan,
  ItineraryStop,
  StopCostBreakdown,
} from '../types/itinerary';
import { activitiesForStop } from './activities';
import { addDaysIso, tripDays } from './date';
import { formatPkr } from './budget';
import { stopSafetyFor } from './safety';

// Split the trip days across the places as evenly as possible,
// extra days to the earlier places. A stop needs at least one
// day: when there are more places than days, the later places
// get zero and the caller drops them instead.
export function splitDays(totalDays: number, placeCount: number): number[] {
  if (placeCount <= 0) {
    return [];
  }
  const base = Math.floor(totalDays / placeCount);
  const extra = totalDays % placeCount;
  return Array.from({ length: placeCount }, (_, index) =>
    index < extra ? base + 1 : base,
  );
}

export function roomsNeeded(travelers: number): number {
  return Math.ceil(travelers / 2);
}

export function formatDriveHours(hours: number): string {
  return `${hours} hr`;
}

export function formatCostRange(lowPkr: number, highPkr: number): string {
  return `PKR ${formatPkr(lowPkr)}–${formatPkr(highPkr)}`;
}

// The drive line on a stop card: time and distance from where the
// traveller comes from. When the leg is not in the bundled
// distances, the honest line is that the drive time is not
// listed, not a guessed number.
export function driveLabel(stop: ItineraryStop): string {
  if (
    stop.driveHours === null ||
    stop.driveKm === null ||
    stop.driveFrom === null
  ) {
    return 'Drive time not listed';
  }
  return `${formatDriveHours(stop.driveHours)} drive · ${formatPkr(stop.driveKm)} km from ${stop.driveFrom}`;
}

// The budget bar verdict: the trip total is a range and the
// budget is one number, so the verdict compares the range
// against it. The wizard budget is compared as a per-person
// budget, because the per-day hint divides the budget by days
// only, matching the per-person day costs in the dataset.
export type BudgetVerdict = 'within' | 'maybe' | 'over';

export function budgetVerdict(
  totalLowPkr: number,
  totalHighPkr: number,
  budgetPkr: number,
): BudgetVerdict {
  if (budgetPkr <= 0 || totalLowPkr > budgetPkr) {
    return 'over';
  }
  if (totalHighPkr <= budgetPkr) {
    return 'within';
  }
  return 'maybe';
}

export const BUDGET_VERDICT_WORD: Record<BudgetVerdict, string> = {
  within: 'Within budget',
  maybe: 'May go over budget',
  over: 'Over budget',
};

// Builds the day-by-day plan, or null when the trip has no
// dates: without dates there is no timeline to split. Places
// that do not fit the days are dropped and reported, so a
// 1-day trip with 3 places shows the first place and says the
// other two did not fit, instead of showing a zero-day stop.
export function deriveItinerary(
  answers: TripSetupAnswers,
  todayIso: string,
  hotelBand: HotelBand = 'mid',
): ItineraryPlan | null {
  if (answers.startDate === null || answers.endDate === null) {
    return null;
  }
  const days = tripDays(answers.startDate, answers.endDate);
  const placeDays = splitDays(days, answers.places.length);
  const keptEntries = answers.places
    .map((destinationId, index) => ({ destinationId, index }))
    .filter(({ index }) => placeDays[index] > 0);
  const kept = keptEntries.map((entry) => entry.destinationId);
  const droppedPlaces = answers.places.filter(
    (_, index) => placeDays[index] <= 0,
  );

  // The car range covers every visited location (the union
  // rule), so it is worked out once for the whole trip.
  const carLow = Math.min(
    ...kept.map(
      (id) =>
        DAILY_COSTS.find((cost) => cost.locationId === id)?.carLowPkr ?? 0,
    ),
  );
  const carHigh = Math.max(
    ...kept.map(
      (id) =>
        DAILY_COSTS.find((cost) => cost.locationId === id)?.carHighPkr ?? 0,
    ),
  );
  const rooms = roomsNeeded(answers.travelers);
  const carShareLow = kept.length > 0 ? carLow / answers.travelers : 0;
  const carShareHigh = kept.length > 0 ? carHigh / answers.travelers : 0;

  let dayOffset = 0;
  const stops: ItineraryStop[] = keptEntries.map((entry, position) => {
    const destinationId = entry.destinationId;
    const stopDays = placeDays[entry.index];
    const isLast = position === keptEntries.length - 1;
    const nights = isLast ? stopDays - 1 : stopDays;
    const startDate = addDaysIso(answers.startDate as string, dayOffset);
    const endDate = addDaysIso(startDate, stopDays - 1);
    dayOffset += stopDays;

    const destination = DESTINATIONS.find((item) => item.id === destinationId);
    const hotel = findPlanHotel(destinationId, hotelBand);
    const dailyCost = DAILY_COSTS.find(
      (cost) => cost.locationId === destinationId,
    );
    const foodMid = dailyCost?.foodMidPkr ?? 0;
    const hotelShareLow =
      hotel !== undefined
        ? (rooms * hotel.priceLowPkr) / answers.travelers
        : 0;
    const hotelShareHigh =
      hotel !== undefined
        ? (rooms * hotel.priceHighPkr) / answers.travelers
        : 0;
    const breakdown: StopCostBreakdown = {
      foodPkr: foodMid * stopDays,
      hotelLowPkr: hotelShareLow * nights,
      hotelHighPkr: hotelShareHigh * nights,
      carLowPkr: carShareLow * stopDays,
      carHighPkr: carShareHigh * stopDays,
      rooms,
    };
    const totalLowPkr =
      breakdown.foodPkr + breakdown.hotelLowPkr + breakdown.carLowPkr;
    const totalHighPkr =
      breakdown.foodPkr + breakdown.hotelHighPkr + breakdown.carHighPkr;

    const previousId = position === 0 ? null : kept[position - 1];
    const driveFrom =
      position === 0
        ? answers.city
        : (DESTINATIONS.find((item) => item.id === previousId)?.name ?? null);
    const leg =
      position === 0
        ? answers.city !== null
          ? findDistance(answers.city, destinationId)
          : undefined
        : previousId !== null
          ? findDistance(previousId, destinationId)
          : undefined;

    const safety = stopSafetyFor(
      destinationId,
      startDate,
      endDate,
      MOCK_ADVISORIES,
      todayIso,
    );

    return {
      id: `stop-${position}`,
      index: position,
      destinationId,
      name: destination?.name ?? destinationId,
      startDate,
      endDate,
      days: stopDays,
      nights,
      hotel: hotel ?? {
        locationId: destinationId,
        name: 'Hotel not listed',
        band: hotelBand,
        priceLowPkr: 0,
        priceHighPkr: 0,
        season: '',
        confidence: 'low',
      },
      driveFrom,
      driveHours: leg?.driveHours ?? null,
      driveKm: leg?.distanceKm ?? null,
      dayCostLowPkr: totalLowPkr / stopDays,
      dayCostHighPkr: totalHighPkr / stopDays,
      totalLowPkr,
      totalHighPkr,
      breakdown,
      safety: safety.safety,
      advisoryText: safety.advisory?.text ?? null,
      activities: activitiesForStop(destinationId, answers.interests),
    };
  });

  return {
    stops,
    totalLowPkr: stops.reduce((sum, stop) => sum + stop.totalLowPkr, 0),
    totalHighPkr: stops.reduce((sum, stop) => sum + stop.totalHighPkr, 0),
    droppedPlaces,
  };
}
