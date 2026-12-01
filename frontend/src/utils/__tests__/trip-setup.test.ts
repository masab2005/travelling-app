import { describe, expect, it } from '@jest/globals';
import {
  interestLabel,
  parseTripSetupAnswers,
  repairPriorityLabel,
  tripSetupAnswersToParam,
} from '../trip-setup';
import { EMPTY_TRIP_SETUP_ANSWERS } from '../../types/trip-setup';
import type { TripSetupAnswers } from '../../types/trip-setup';

const FULL_ANSWERS: TripSetupAnswers = {
  city: 'Islamabad',
  startDate: '2026-12-12',
  endDate: '2026-12-16',
  places: ['hunza', 'skardu'],
  interests: ['nature', 'food'],
  budgetPkr: 60000,
  travelers: 2,
  priority: 'cheap',
};

describe('repairPriorityLabel', () => {
  it('returns the exact words on the step 6 cards', () => {
    expect(repairPriorityLabel('cheap')).toBe('Keep it cheap');
    expect(repairPriorityLabel('interests')).toBe('Keep my interests');
    expect(repairPriorityLabel('close')).toBe(
      'Keep my plan close to the original',
    );
  });
});

describe('interestLabel', () => {
  it('returns the chip labels', () => {
    expect(interestLabel('nature')).toBe('Nature');
    expect(interestLabel('adventure')).toBe('Adventure');
    expect(interestLabel('culture')).toBe('Culture');
    expect(interestLabel('relaxation')).toBe('Relaxation');
    expect(interestLabel('food')).toBe('Food');
    expect(interestLabel('trekking')).toBe('Trekking');
  });
});

describe('tripSetupAnswersToParam and parseTripSetupAnswers', () => {
  it('round-trips a full set of answers', () => {
    expect(parseTripSetupAnswers(tripSetupAnswersToParam(FULL_ANSWERS))).toEqual(
      FULL_ANSWERS,
    );
  });

  it('round-trips the empty answers', () => {
    expect(
      parseTripSetupAnswers(
        tripSetupAnswersToParam(EMPTY_TRIP_SETUP_ANSWERS),
      ),
    ).toEqual(EMPTY_TRIP_SETUP_ANSWERS);
  });

  it('rejects a missing param, an array, and bad JSON', () => {
    expect(parseTripSetupAnswers(undefined)).toBeNull();
    expect(parseTripSetupAnswers(['x'])).toBeNull();
    expect(parseTripSetupAnswers('{not json')).toBeNull();
    expect(parseTripSetupAnswers('"just a string"')).toBeNull();
  });

  it('rejects a wrong city, place, interest or priority', () => {
    // Hand-built JSON, because the guard is what is tested: a
    // typed TripSetupAnswers could never hold these values.
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, city: 'Paris' }),
      ),
    ).toBeNull();
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, places: ['atlantis'] }),
      ),
    ).toBeNull();
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, interests: ['skiing'] }),
      ),
    ).toBeNull();
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, priority: 'fastest' }),
      ),
    ).toBeNull();
  });

  it('rejects a bad date, budget or traveler count', () => {
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, startDate: '12 Dec 2026' }),
      ),
    ).toBeNull();
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, budgetPkr: -100 }),
      ),
    ).toBeNull();
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, travelers: 0 }),
      ),
    ).toBeNull();
    expect(
      parseTripSetupAnswers(
        JSON.stringify({ ...FULL_ANSWERS, travelers: 11 }),
      ),
    ).toBeNull();
  });
});
