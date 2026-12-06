import { describe, expect, it } from '@jest/globals';
import type { DemoTrip, DestinationAssessment } from '../../services/demo-trips';
import {
  alertDestinations,
  presentedTripStatus,
} from '../advisory-presentation';

function assessment(
  status: DestinationAssessment['status'],
  label?: 1 | 2,
): DestinationAssessment {
  return {
    status,
    reason: 'Historical model result.',
    evidence:
      label === undefined
        ? []
        : [
            {
              segment_id: `segment-${label}`,
              text: 'Historical advisory evidence.',
              predicted_label: label,
              class2_probability: label === 2 ? 0.9 : 0.1,
              uncertain: false,
              hazard_date_range: '2022-07-20 to 2022-07-26',
            },
          ],
  };
}

function trip(
  status: DemoTrip['status'],
  destinationStatuses: DemoTrip['destination_statuses'],
): DemoTrip {
  return {
    trip_id: 'demo-trip',
    traveler_id: 'demo-user',
    trip_name: 'Historical demo trip',
    start_date: '2022-07-22',
    end_date: '2022-07-24',
    destination_ids: Object.keys(destinationStatuses),
    status,
    destination_statuses: destinationStatuses,
    available_destination_statuses: destinationStatuses,
    pdf_filename: 'historic-advisory.pdf',
    advisory_issue_date: '19 July 2022',
    advisory_hazard_date_range: '2022-07-20 to 2022-07-26',
  };
}

describe('demo advisory presentation', () => {
  it('shows Alert only when Class 2 evidence supports it', () => {
    const item = trip('alert', { hunza: assessment('alert', 2) });
    expect(presentedTripStatus(item)).toBe('alert');
    expect(alertDestinations(item)).toHaveLength(1);
  });

  it('shows Caution only when Class 1 evidence supports it', () => {
    const item = trip('caution', { swat: assessment('caution', 1) });
    expect(presentedTripStatus(item)).toBe('caution');
    expect(alertDestinations(item)).toHaveLength(1);
  });

  it('does not turn a no-evidence result into Safe or a model class', () => {
    const item = trip('safe', { naran: assessment('safe') });
    expect(presentedTripStatus(item)).toBe('unavailable');
    expect(alertDestinations(item)).toHaveLength(0);
  });

  it('rejects a status that does not match the evidence class', () => {
    const item = trip('alert', { hunza: assessment('alert', 1) });
    expect(presentedTripStatus(item)).toBe('unavailable');
    expect(alertDestinations(item)).toHaveLength(0);
  });
});
