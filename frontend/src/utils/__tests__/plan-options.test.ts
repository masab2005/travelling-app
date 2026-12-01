import { describe, expect, it } from '@jest/globals';
import type { TripSetupAnswers } from '../../types/trip-setup';
import { buildTripPlanOptions } from '../plan-options';

const ANSWERS: TripSetupAnswers = {
  city: 'Islamabad',
  startDate: '2026-12-12',
  endDate: '2026-12-16',
  places: ['hunza', 'naran'],
  interests: ['nature'],
  budgetPkr: 60000,
  travelers: 2,
  priority: 'cheap',
};

describe('buildTripPlanOptions', () => {
  it('puts the priority-matched option first and provides three hotel tiers', () => {
    const options = buildTripPlanOptions(ANSWERS, '2026-11-30');

    expect(options.map((option) => option.band)).toEqual([
      'budget',
      'mid',
      'luxury',
    ]);
    expect(options.map((option) => option.recommended)).toEqual([
      true,
      false,
      false,
    ]);
    expect(options.map((option) => option.plan.stops[0].hotel.name)).toEqual([
      'Tourist Cottage',
      "Eagle's Nest Hotel",
      'Hunza Serena Hotel',
    ]);
  });

  it('keeps the destinations the user selected and recommends a balanced stay for other priorities', () => {
    const options = buildTripPlanOptions(
      { ...ANSWERS, priority: 'interests' },
      '2026-11-30',
    );

    expect(options[0].band).toBe('mid');
    expect(options[0].plan.stops.map((stop) => stop.destinationId)).toEqual([
      'hunza',
      'naran',
    ]);
    expect(options).toHaveLength(3);
  });
});
