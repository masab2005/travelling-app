// The original balanced plan's selected mid-band hotels. The full
// catalog is bundled from hotels.csv and powers the three hotel-tier
// options shown after trip setup.
//
// For budget and luxury tiers, choose the highest-confidence listing
// first, then the lowest low price. Confidence remains on each hotel
// so the UI can disclose when a price estimate is less certain.
import type { DestinationId } from '../types/trip-setup';
import { HOTEL_CATALOG } from './hotel-catalog';

export type PlanHotel = {
  locationId: DestinationId;
  name: string;
  band: HotelBand;
  priceLowPkr: number;
  priceHighPkr: number;
  season: string;
  confidence: 'high' | 'medium' | 'low';
};

export type HotelBand = 'budget' | 'mid' | 'luxury';

export const PLAN_HOTELS: readonly PlanHotel[] = [
  {
    locationId: 'hunza',
    name: "Eagle's Nest Hotel",
    band: 'mid',
    priceLowPkr: 10000,
    priceHighPkr: 20000,
    season: 'off-peak',
    confidence: 'medium',
  },
  {
    locationId: 'skardu',
    name: 'Concordia Motel Baltistan',
    band: 'mid',
    priceLowPkr: 10000,
    priceHighPkr: 15000,
    season: 'peak',
    confidence: 'medium',
  },
  {
    locationId: 'gilgit',
    name: 'Grand Continental Hotel',
    band: 'mid',
    priceLowPkr: 4000,
    priceHighPkr: 6000,
    season: 'peak',
    confidence: 'medium',
  },
  {
    locationId: 'naran',
    name: 'Pine Park Hotel',
    band: 'mid',
    priceLowPkr: 8000,
    priceHighPkr: 18000,
    season: 'peak',
    confidence: 'medium',
  },
  {
    locationId: 'swat',
    name: 'Greens Hotel Kalam',
    band: 'mid',
    priceLowPkr: 8500,
    priceHighPkr: 10500,
    season: 'peak',
    confidence: 'medium',
  },
  {
    locationId: 'murree',
    name: 'Hotel One Bhurban',
    band: 'mid',
    priceLowPkr: 22093,
    priceHighPkr: 40596,
    season: 'peak',
    confidence: 'medium',
  },
  {
    locationId: 'chitral',
    name: 'Chitral Inn',
    band: 'mid',
    priceLowPkr: 8000,
    priceHighPkr: 14500,
    season: 'peak',
    confidence: 'medium',
  },
  {
    locationId: 'dir',
    name: 'Green Valley Hotel',
    band: 'mid',
    priceLowPkr: 4000,
    priceHighPkr: 7000,
    season: 'peak',
    confidence: 'medium',
  },
  {
    locationId: 'neelum',
    name: 'Mir Continental Keran',
    band: 'mid',
    priceLowPkr: 6000,
    priceHighPkr: 6000,
    season: 'peak',
    confidence: 'low',
  },
];

export function findPlanHotel(
  locationId: DestinationId,
  band: HotelBand = 'mid',
): PlanHotel | undefined {
  if (band === 'mid') {
    return PLAN_HOTELS.find((hotel) => hotel.locationId === locationId);
  }
  const confidenceRank = { high: 0, medium: 1, low: 2 } as const;
  return HOTEL_CATALOG
    .filter((hotel) => hotel.locationId === locationId && hotel.band === band)
    .sort(
      (left, right) =>
        confidenceRank[left.confidence] - confidenceRank[right.confidence] ||
        left.priceLowPkr - right.priceLowPkr ||
        left.name.localeCompare(right.name),
    )[0];
}

export function isHotelBand(value: unknown): value is HotelBand {
  return value === 'budget' || value === 'mid' || value === 'luxury';
}
