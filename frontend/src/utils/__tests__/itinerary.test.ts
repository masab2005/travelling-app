import { describe, expect, it } from '@jest/globals';
import { ACTIVITIES } from '../../data/activities';
import { DAILY_COSTS } from '../../data/daily-costs';
import { DESTINATIONS } from '../../data/destinations';
import { DISTANCES } from '../../data/distances';
import { PLAN_HOTELS } from '../../data/hotels';
import type { TripSetupAnswers } from '../../types/trip-setup';
import {
  activitiesForStop,
  activityFeeLabel,
  activityHoursLabel,
} from '../activities';
import {
  budgetVerdict,
  deriveItinerary,
  driveLabel,
  splitDays,
} from '../itinerary';

const TODAY = '2026-11-29';

// The Swat-Naran sample trip from the planner rules spec
// section 1: 6 days, 2 travellers, mid band. The spec's worked
// check is PKR 61,250-110,250 per person, so the derivation must
// reproduce it exactly.
const SWAT_NARAN: TripSetupAnswers = {
  city: 'Islamabad',
  startDate: '2026-12-19',
  endDate: '2026-12-24',
  places: ['swat', 'naran'],
  interests: ['nature'],
  budgetPkr: 60000,
  travelers: 2,
  priority: 'cheap',
};

const HUNZA_SKARDU: TripSetupAnswers = {
  city: 'Islamabad',
  startDate: '2026-12-12',
  endDate: '2026-12-16',
  places: ['hunza', 'skardu'],
  interests: ['nature', 'food'],
  budgetPkr: 60000,
  travelers: 2,
  priority: 'cheap',
};

describe('splitDays', () => {
  it('splits evenly, extra days to the earlier places', () => {
    expect(splitDays(5, 2)).toEqual([3, 2]);
    expect(splitDays(7, 2)).toEqual([4, 3]);
    expect(splitDays(6, 3)).toEqual([2, 2, 2]);
    expect(splitDays(4, 3)).toEqual([2, 1, 1]);
  });

  it('gives later places zero days when the trip is too short', () => {
    expect(splitDays(1, 3)).toEqual([1, 0, 0]);
  });

  it('returns no days when there are no places', () => {
    expect(splitDays(5, 0)).toEqual([]);
  });
});

describe('deriveItinerary', () => {
  it('reproduces the spec worked check for Swat-Naran', () => {
    const plan = deriveItinerary(SWAT_NARAN, TODAY);
    expect(plan).not.toBeNull();
    if (plan === null) {
      return;
    }
    expect(plan.totalLowPkr).toBe(61250);
    expect(plan.totalHighPkr).toBe(110250);
    expect(plan.stops).toHaveLength(2);
    expect(plan.droppedPlaces).toEqual([]);
  });

  it('splits the Swat-Naran days 3 and 3, nights 3 and 2', () => {
    const plan = deriveItinerary(SWAT_NARAN, TODAY);
    if (plan === null) {
      throw new Error('expected a plan');
    }
    const [swat, naran] = plan.stops;
    expect([swat.days, naran.days]).toEqual([3, 3]);
    expect([swat.nights, naran.nights]).toEqual([3, 2]);
    expect(swat.startDate).toBe('2026-12-19');
    expect(swat.endDate).toBe('2026-12-21');
    expect(naran.startDate).toBe('2026-12-22');
    expect(naran.endDate).toBe('2026-12-24');
    // Per-stop totals, from the same worked check.
    expect(swat.totalLowPkr).toBe(32250);
    expect(swat.totalHighPkr).toBe(53250);
    expect(naran.totalLowPkr).toBe(29000);
    expect(naran.totalHighPkr).toBe(57000);
  });

  it('picks the named mid-band hotel for each stop', () => {
    const plan = deriveItinerary(SWAT_NARAN, TODAY);
    if (plan === null) {
      throw new Error('expected a plan');
    }
    expect(plan.stops[0].hotel.name).toBe('Greens Hotel Kalam');
    expect(plan.stops[1].hotel.name).toBe('Pine Park Hotel');
  });

  it('uses the real drive times from the bundled distances', () => {
    const plan = deriveItinerary(SWAT_NARAN, TODAY);
    if (plan === null) {
      throw new Error('expected a plan');
    }
    const [swat, naran] = plan.stops;
    expect(swat.driveFrom).toBe('Islamabad');
    expect(swat.driveHours).toBe(3.5);
    expect(swat.driveKm).toBe(230);
    expect(naran.driveFrom).toBe('Swat');
    expect(naran.driveHours).toBe(7);
    expect(naran.driveKm).toBe(300);
    expect(driveLabel(swat)).toBe('3.5 hr drive · 230 km from Islamabad');
  });

  it('totals the Hunza-Skardu trip for the budget bar', () => {
    const plan = deriveItinerary(HUNZA_SKARDU, TODAY);
    if (plan === null) {
      throw new Error('expected a plan');
    }
    expect(plan.totalLowPkr).toBe(75000);
    expect(plan.totalHighPkr).toBe(115000);
    expect(plan.stops[0].hotel.name).toBe("Eagle's Nest Hotel");
    expect(plan.stops[1].hotel.name).toBe('Concordia Motel Baltistan');
    expect(plan.stops[0].driveHours).toBe(15);
    expect(plan.stops[1].driveHours).toBe(7.5);
  });

  it('drops places that do not fit the days and says so', () => {
    const plan = deriveItinerary(
      { ...HUNZA_SKARDU, startDate: '2026-12-12', endDate: '2026-12-12', places: ['hunza', 'skardu', 'gilgit'] },
      TODAY,
    );
    if (plan === null) {
      throw new Error('expected a plan');
    }
    expect(plan.stops).toHaveLength(1);
    expect(plan.stops[0].destinationId).toBe('hunza');
    expect(plan.droppedPlaces).toEqual(['skardu', 'gilgit']);
  });

  it('returns null without dates', () => {
    expect(
      deriveItinerary({ ...HUNZA_SKARDU, startDate: null, endDate: null }, TODAY),
    ).toBeNull();
  });

  it('marks December dates as no data, never green', () => {
    // 12-16 December is past the 14-day advisory window from
    // 29 November, so both stops are grey.
    const plan = deriveItinerary(HUNZA_SKARDU, TODAY);
    if (plan === null) {
      throw new Error('expected a plan');
    }
    expect(plan.stops.map((stop) => stop.safety)).toEqual([
      'nodata',
      'nodata',
    ]);
  });
});

describe('activitiesForStop', () => {
  it('puts the best interest match first', () => {
    const activities = activitiesForStop('swat', ['nature', 'food']);
    // Bahrain carries both nature and food, so it leads.
    expect(activities[0].name).toBe('Bahrain');
    expect(activities).toHaveLength(3);
  });

  it('still shows activities when no tag matches', () => {
    // Hunza has no food-tagged attraction in the dataset, so a
    // food lover gets the other activities instead of an empty
    // list.
    const activities = activitiesForStop('hunza', ['food']);
    expect(activities.length).toBeGreaterThan(0);
  });
});

describe('activityHoursLabel and activityFeeLabel', () => {
  it('shows a 1 day activity as a full day, never as a number', () => {
    const miandam = ACTIVITIES.find(
      (activity) => activity.id === 'swat_miandam',
    );
    if (miandam === undefined) {
      throw new Error('expected Miandam Valley in the bundle');
    }
    expect(activityHoursLabel(miandam)).toBe('Full day');
  });

  it('reads hour ranges as ranges', () => {
    const kundol = ACTIVITIES.find(
      (activity) => activity.id === 'swat_kundol_lake',
    );
    if (kundol === undefined) {
      throw new Error('expected Kundol Lake in the bundle');
    }
    expect(activityHoursLabel(kundol)).toBe('4–6 hr');
  });

  it('has no hours label when the dataset has none', () => {
    const bahrain = ACTIVITIES.find(
      (activity) => activity.id === 'swat_bahrain',
    );
    if (bahrain === undefined) {
      throw new Error('expected Bahrain in the bundle');
    }
    expect(activityHoursLabel(bahrain)).toBeNull();
  });

  it('shows a blank fee as not listed, never free', () => {
    const dudipatsar = ACTIVITIES.find(
      (activity) => activity.id === 'naran_dudipatsar_lake',
    );
    if (dudipatsar === undefined) {
      throw new Error('expected Dudipatsar Lake in the bundle');
    }
    expect(activityFeeLabel(dudipatsar)).toBe('Fee not listed');
  });

  it('shows 0 to 0 as free and a range as a range', () => {
    const attabad = ACTIVITIES.find(
      (activity) => activity.id === 'hunza_attabad_lake',
    );
    const altit = ACTIVITIES.find(
      (activity) => activity.id === 'hunza_altit_fort',
    );
    if (attabad === undefined || altit === undefined) {
      throw new Error('expected the Hunza activities in the bundle');
    }
    expect(activityFeeLabel(attabad)).toBe('Free');
    expect(activityFeeLabel(altit)).toBe('PKR 650–1,650');
  });
});

describe('budgetVerdict', () => {
  it('is within when even the high end fits', () => {
    expect(budgetVerdict(100, 200, 300)).toBe('within');
  });

  it('may go over when the range straddles the budget', () => {
    expect(budgetVerdict(100, 200, 150)).toBe('maybe');
  });

  it('is over when even the low end is past the budget', () => {
    expect(budgetVerdict(100, 200, 50)).toBe('over');
  });

  it('is over when there is no budget', () => {
    expect(budgetVerdict(100, 200, 0)).toBe('over');
  });
});

describe('bundled data covers every destination', () => {
  it('has one hotel, one daily cost and activities per place', () => {
    for (const destination of DESTINATIONS) {
      expect(
        PLAN_HOTELS.some((hotel) => hotel.locationId === destination.id),
      ).toBe(true);
      expect(
        DAILY_COSTS.some((cost) => cost.locationId === destination.id),
      ).toBe(true);
      expect(
        ACTIVITIES.some(
          (activity) => activity.locationId === destination.id,
        ),
      ).toBe(true);
    }
  });

  it('has every origin-to-location and inter-location leg', () => {
    expect(DISTANCES).toHaveLength(162);
    for (const destination of DESTINATIONS) {
      expect(
        DISTANCES.some(
          (leg) => leg.from === 'Islamabad' && leg.to === destination.id,
        ),
      ).toBe(true);
    }
  });
});
