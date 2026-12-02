import { describe, expect, it } from '@jest/globals';
import type {
  DemoTrip,
  DestinationAssessment,
} from '../../services/demo-trips';
import type { TripSetupAnswers } from '../../types/trip-setup';
import { suggestTripRepair } from '../repair-trip';

const SAFE_ASSESSMENT: DestinationAssessment = {
  status: 'safe',
  reason: 'No matching travel notice.',
  evidence: [],
};

function demoTrip(
  overrides: Record<string, DestinationAssessment>,
  hazardDateRange: string | null = '2026-12-10 to 2026-12-14',
): DemoTrip {
  const availableStatuses = {
    hunza: SAFE_ASSESSMENT,
    skardu: SAFE_ASSESSMENT,
    gilgit: SAFE_ASSESSMENT,
    naran: SAFE_ASSESSMENT,
    swat: SAFE_ASSESSMENT,
    murree_galliyat: SAFE_ASSESSMENT,
    chitral: SAFE_ASSESSMENT,
    dir: SAFE_ASSESSMENT,
    neelum_valley: SAFE_ASSESSMENT,
    ...overrides,
  };
  return {
    trip_id: 'demo-trip',
    traveler_id: 'demo',
    trip_name: 'Hunza and Skardu trip',
    start_date: '2026-12-12',
    end_date: '2026-12-16',
    destination_ids: ['hunza', 'skardu'],
    status: 'alert',
    destination_statuses: {
      hunza: { ...SAFE_ASSESSMENT, status: 'alert' },
      skardu: { ...SAFE_ASSESSMENT, status: 'alert' },
    },
    available_destination_statuses: availableStatuses,
    pdf_filename: 'advisory.pdf',
    advisory_issue_date: '11 December 2026',
    advisory_hazard_date_range: hazardDateRange,
  };
}

const answers: TripSetupAnswers = {
  city: 'Islamabad',
  startDate: '2026-12-12',
  endDate: '2026-12-16',
  places: ['hunza', 'naran', 'skardu'],
  interests: ['nature'],
  budgetPkr: 60000,
  travelers: 2,
  priority: 'cheap',
};

describe('suggestTripRepair', () => {
  it('replaces affected stops with unmentioned destinations and keeps safe stops', () => {
    const result = suggestTripRepair(
      answers,
      demoTrip({
        hunza: { ...SAFE_ASSESSMENT, status: 'alert' },
        skardu: { ...SAFE_ASSESSMENT, status: 'caution' },
      }),
    );

    expect(result.kind).toBe('ready');
    if (result.kind !== 'ready') {
      throw new Error('Expected a repaired route.');
    }
    expect(result.answers.places).toEqual(['dir', 'naran', 'chitral']);
    expect(result.changes).toEqual([
      { from: 'hunza', to: 'dir' },
      { from: 'skardu', to: 'chitral' },
    ]);
    expect(result.dateShift).toBeNull();
  });

  it('moves dates after the advisory when there are not enough safe replacements', () => {
    const result = suggestTripRepair(
      { ...answers, places: ['hunza'] },
      demoTrip({
        hunza: { ...SAFE_ASSESSMENT, status: 'alert' },
        dir: { ...SAFE_ASSESSMENT, status: 'caution' },
        chitral: { ...SAFE_ASSESSMENT, status: 'alert' },
        murree_galliyat: { ...SAFE_ASSESSMENT, status: 'caution' },
        neelum_valley: { ...SAFE_ASSESSMENT, status: 'alert' },
        naran: { ...SAFE_ASSESSMENT, status: 'caution' },
        skardu: { ...SAFE_ASSESSMENT, status: 'alert' },
        swat: { ...SAFE_ASSESSMENT, status: 'caution' },
        gilgit: { ...SAFE_ASSESSMENT, status: 'alert' },
      }),
    );

    expect(result.kind).toBe('ready');
    if (result.kind !== 'ready') {
      throw new Error('Expected a date-shifted trip.');
    }
    expect(result.answers).toMatchObject({
      startDate: '2026-12-15',
      endDate: '2026-12-19',
      places: ['hunza'],
    });
    expect(result.dateShift).toEqual({
      fromStartDate: '2026-12-12',
      fromEndDate: '2026-12-16',
      toStartDate: '2026-12-15',
      toEndDate: '2026-12-19',
      advisoryEndDate: '2026-12-14',
    });
  });

  it('does not guess new dates when the advisory period is missing', () => {
    const result = suggestTripRepair(
      { ...answers, places: ['hunza'] },
      demoTrip(
        {
          hunza: { ...SAFE_ASSESSMENT, status: 'alert' },
          dir: { ...SAFE_ASSESSMENT, status: 'caution' },
          chitral: { ...SAFE_ASSESSMENT, status: 'alert' },
          murree_galliyat: { ...SAFE_ASSESSMENT, status: 'caution' },
          neelum_valley: { ...SAFE_ASSESSMENT, status: 'alert' },
          naran: { ...SAFE_ASSESSMENT, status: 'caution' },
          skardu: { ...SAFE_ASSESSMENT, status: 'alert' },
          swat: { ...SAFE_ASSESSMENT, status: 'caution' },
          gilgit: { ...SAFE_ASSESSMENT, status: 'alert' },
        },
        null,
      ),
    );
    expect(result).toEqual({
      kind: 'no-alternatives',
      affectedPlaces: ['hunza'],
    });
  });

  it('reports that no repair is needed when every stop has no matching alert', () => {
    expect(suggestTripRepair(answers, demoTrip({}))).toEqual({
      kind: 'not-needed',
    });
  });
});
