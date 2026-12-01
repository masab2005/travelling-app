import type { HotelBand } from '../data/hotels';
import type { ItineraryPlan } from '../types/itinerary';
import type { TripSetupAnswers } from '../types/trip-setup';
import { deriveItinerary } from './itinerary';

export type TripPlanOption = {
  band: HotelBand;
  title: string;
  subtitle: string;
  recommended: boolean;
  plan: ItineraryPlan;
};

const OPTION_DETAILS: Record<
  HotelBand,
  { title: string; subtitle: string }
> = {
  budget: {
    title: 'Value stays',
    subtitle: 'Budget hotels and lower estimated costs',
  },
  mid: {
    title: 'Balanced stays',
    subtitle: 'Mid-range hotels for a balanced trip',
  },
  luxury: {
    title: 'Comfort stays',
    subtitle: 'Higher-end hotels at a higher estimated cost',
  },
};

export function recommendedHotelBand(
  priority: TripSetupAnswers['priority'],
): HotelBand {
  return priority === 'cheap' ? 'budget' : 'mid';
}

export function buildTripPlanOptions(
  answers: TripSetupAnswers,
  todayIso: string,
): TripPlanOption[] {
  const recommendedBand = recommendedHotelBand(answers.priority);
  const bands: HotelBand[] = [
    recommendedBand,
    ...(['budget', 'mid', 'luxury'] as const).filter(
      (band) => band !== recommendedBand,
    ),
  ];

  return bands.map((band, index) => {
    const plan = deriveItinerary(answers, todayIso, band);
    if (plan === null) {
      throw new Error('Trip dates are required to build plan options.');
    }
    return {
      band,
      ...OPTION_DETAILS[band],
      recommended: index === 0,
      plan,
    };
  });
}
