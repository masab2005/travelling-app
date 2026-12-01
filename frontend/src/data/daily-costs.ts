// Daily costs bundled from daily_costs.csv (2026-11-27): the
// mid-band food figure per person per day and the private-car
// range per day for each location. The planner rules spec
// section 1 builds the day cost from these two numbers plus
// the hotel share, so they are the only daily-cost inputs
// the itinerary math needs.
import type { DestinationId } from '../types/trip-setup';

export type DailyCost = {
  locationId: DestinationId;
  foodMidPkr: number;
  carLowPkr: number;
  carHighPkr: number;
};

export const DAILY_COSTS: readonly DailyCost[] = [
  { locationId: 'hunza', foodMidPkr: 4500, carLowPkr: 13000, carHighPkr: 21000 },
  { locationId: 'skardu', foodMidPkr: 4500, carLowPkr: 13000, carHighPkr: 22000 },
  { locationId: 'gilgit', foodMidPkr: 4000, carLowPkr: 13000, carHighPkr: 21000 },
  { locationId: 'naran', foodMidPkr: 3000, carLowPkr: 10000, carHighPkr: 20000 },
  { locationId: 'swat', foodMidPkr: 2500, carLowPkr: 8000, carHighPkr: 15000 },
  { locationId: 'murree', foodMidPkr: 2500, carLowPkr: 5500, carHighPkr: 10000 },
  { locationId: 'chitral', foodMidPkr: 3500, carLowPkr: 4000, carHighPkr: 6000 },
  { locationId: 'dir', foodMidPkr: 2500, carLowPkr: 8000, carHighPkr: 15000 },
  { locationId: 'neelum', foodMidPkr: 4000, carLowPkr: 6500, carHighPkr: 20000 },
];
