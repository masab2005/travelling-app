// The day-by-day plan the plan screen shows, derived from the
// wizard answers by src/utils/itinerary.ts. Everything on a stop
// card and on the stop detail screen comes from here: no screen
// computes costs, drive times or safety on its own.
//
// Costs are per person, per the planner rules spec section 1:
// food + hotel share + car share, always a range. The car share
// uses the union of the car ranges across all visited locations.
import type { Activity } from '../data/activities';
import type { PlanHotel } from '../data/hotels';
import type { DestinationId } from './trip-setup';

// A stop's safety for its dates. 'nodata' is the grey state from
// the spec section 2: the trip dates fall outside the advisory
// window, so the stop is never shown green.
export type StopSafety = 'safe' | 'watch' | 'alert' | 'nodata';

export type StopCostBreakdown = {
  // Food is a single number: the mid food figure times the days.
  foodPkr: number;
  // Hotel and car are ranges, per person for this stop.
  hotelLowPkr: number;
  hotelHighPkr: number;
  carLowPkr: number;
  carHighPkr: number;
  // Double rooms hold 2 people: rooms = ceil(travellers / 2).
  rooms: number;
};

export type ItineraryStop = {
  id: string;
  index: number;
  destinationId: DestinationId;
  name: string;
  startDate: string;
  endDate: string;
  days: number;
  nights: number;
  hotel: PlanHotel;
  // Where the drive into this stop starts: the start city for the
  // first stop, the previous place after that. Null when unknown.
  driveFrom: string | null;
  driveHours: number | null;
  driveKm: number | null;
  // Per person, per day for this stop.
  dayCostLowPkr: number;
  dayCostHighPkr: number;
  // Per person for this stop.
  totalLowPkr: number;
  totalHighPkr: number;
  breakdown: StopCostBreakdown;
  safety: StopSafety;
  // The mock advisory sentence for this stop, if it has one.
  advisoryText: string | null;
  activities: Activity[];
};

export type ItineraryPlan = {
  stops: ItineraryStop[];
  // Per person for the whole trip.
  totalLowPkr: number;
  totalHighPkr: number;
  // Places that did not fit the trip days: a stop needs at least
  // one day, so a short trip with many places drops the later
  // ones instead of showing a zero-day stop.
  droppedPlaces: DestinationId[];
};
