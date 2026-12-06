import { View as MockView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { router, useLocalSearchParams } from 'expo-router';
import { tripSetupAnswersToParam } from '../../utils/trip-setup';
import { addDaysIso, toIsoDate } from '../../utils/date';
import type { SavedTripRecord } from '../../types/trip';
import type { TripSetupAnswers } from '../../types/trip-setup';
import { useTrips } from '../../store/TripContext';
import PlanRoute from '../../../app/plan';

// Reanimated is a native animation library: under Jest it is
// replaced with a plain stand-in, as in HomeScreen.test.tsx. The
// stand-in runs the style function once with the shared value as
// a plain object; the real stagger is judged on a phone, not here.
jest.mock('react-native-reanimated', () => {
  return {
    __esModule: true,
    default: {
      View: MockView,
    },
    useSharedValue: (initial: number) => ({ value: initial }),
    useAnimatedStyle: (fn: () => object) => fn(),
    useReducedMotion: () => false,
    withTiming: (value: number) => value,
    // The staggered row entrance delays its timing. The stand-in
    // applies the delay immediately, so every row renders visible
    // and the assertions below still test content, not timing.
    withDelay: (_delay: number, animation: unknown) => animation,
  };
});

// The router is mocked with fresh jest functions created inside
// the factory: the factory cannot reference variables from this
// file, so the mocked router is read back through the import
// above and asserted on with jest.mocked.
jest.mock('expo-router', () => ({
  __esModule: true,
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('../../store/TripContext', () => ({
  __esModule: true,
  useTrips: jest.fn(),
}));

const ANSWERS: TripSetupAnswers = {
  city: 'Islamabad',
  startDate: '2026-12-12',
  endDate: '2026-12-16',
  places: ['hunza', 'skardu'],
  interests: ['nature', 'food'],
  budgetPkr: 60000,
  travelers: 2,
  priority: 'cheap',
};

function tripStore(
  trips: SavedTripRecord[] = [],
): ReturnType<typeof useTrips> {
  return {
    status: 'ready',
    errorMessage: null,
    isSignedIn: true,
    trips,
    getTripById: (tripId) => trips.find((trip) => trip.id === tripId),
    createTrip: async () => {
      throw new Error('Not used in this test.');
    },
    updateTrip: async () => {
      throw new Error('Not used in this test.');
    },
    retry: async () => {},
  };
}

beforeEach(() => {
  jest.mocked(useTrips).mockReturnValue(tripStore());
});

// Dates near today, so the trip sits inside the 14-day advisory
// window whatever day the tests run: a December trip is past the
// window and shows the grey "No advisory data yet" state, while
// these dates show the real green and yellow states.
function nearTodayAnswers(
  overrides: Partial<TripSetupAnswers>,
): TripSetupAnswers {
  const todayIso = toIsoDate(new Date());
  return {
    ...ANSWERS,
    startDate: addDaysIso(todayIso, 2),
    endDate: addDaysIso(todayIso, 4),
    ...overrides,
  };
}

function beyondWindowAnswers(): TripSetupAnswers {
  const todayIso = toIsoDate(new Date());
  return {
    ...ANSWERS,
    startDate: addDaysIso(todayIso, 20),
    endDate: addDaysIso(todayIso, 24),
  };
}

describe('plan placeholder', () => {
  beforeEach(() => {
    jest.mocked(router.replace).mockClear();
    jest.mocked(router.push).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the trip summary built from the wizard answers', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(ANSWERS) });
    const { getByTestId, getByText } = await render(<PlanRoute />);
    // The hero names the trip by its places and says where you
    // start; the length sits in the cost strip as its own line.
    expect(getByTestId('plan-heading')).toHaveTextContent('Hunza and Skardu');
    expect(getByTestId('plan-summary-city')).toHaveTextContent(
      'From Islamabad',
    );
    expect(getByText('5 days')).toBeTruthy();
    expect(getByTestId('plan-summary-dates')).toHaveTextContent(
      '12 Dec 2026 – 16 Dec 2026',
    );
    expect(getByTestId('plan-summary-places')).toHaveTextContent(
      'Hunza, Skardu',
    );
    expect(getByTestId('plan-summary-interests')).toHaveTextContent(
      'Nature, Food',
    );
    // The total and the per-day figure are one block, each with
    // its own line, so neither truncates on a narrow phone.
    expect(getByTestId('plan-summary-budget')).toHaveTextContent(
      'PKR 60,000',
    );
    expect(getByText('About PKR 12,000 per day')).toBeTruthy();
    expect(getByTestId('plan-summary-travelers')).toHaveTextContent(
      '2 travelers',
    );
    expect(getByTestId('plan-summary-priority')).toHaveTextContent(
      'Keep it cheap',
    );
  });

  it('reopens a saved trip by id instead of requiring route-encoded answers', async () => {
    const savedTrip: SavedTripRecord = {
      id: 'trip-saved-hunza',
      ownerId: 'demo',
      createdAt: '2026-11-30T12:00:00.000Z',
      hotelBand: 'budget',
      answers: ANSWERS,
    };
    jest.mocked(useTrips).mockReturnValue(tripStore([savedTrip]));
    jest.mocked(useLocalSearchParams).mockReturnValue({
      tripId: savedTrip.id,
    });

    const { getByTestId, getByText } = await render(<PlanRoute />);

    expect(getByTestId('plan-heading')).toHaveTextContent(
      'Hunza and Skardu',
    );
    expect(getByTestId('plan-summary-city')).toHaveTextContent(
      'From Islamabad',
    );
    expect(getByText('Tourist Cottage')).toBeTruthy();
  });

  it('asks the user to sign in before resolving a saved trip', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      tripId: 'trip-saved-hunza',
    });
    jest.mocked(useTrips).mockReturnValue({
      ...tripStore(),
      isSignedIn: false,
    });

    const { getByTestId, getByText } = await render(<PlanRoute />);

    expect(getByText('Sign in to open this trip')).toBeTruthy();
    await fireEvent.press(getByTestId('plan-sign-in-button'));
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/login');
  });

  it('says "1 traveler" for a solo trip', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      answers: tripSetupAnswersToParam({ ...ANSWERS, travelers: 1 }),
    });
    const { getByTestId } = await render(<PlanRoute />);
    expect(getByTestId('plan-summary-travelers')).toHaveTextContent(
      '1 traveler',
    );
  });

  it('Back to Home goes to Home', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(ANSWERS) });
    const { getByTestId } = await render(<PlanRoute />);
    await fireEvent.press(getByTestId('plan-home-button'));
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/home');
  });

  it('a missing param shows the empty state', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    const { getByTestId, getByText } = await render(<PlanRoute />);
    expect(getByText('No trip planned yet')).toBeTruthy();
    await fireEvent.press(getByTestId('plan-empty-plan-button'));
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/trip-setup');
  });

  it('a corrupt param shows the empty state', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      answers: '{not json',
    });
    const { getByText } = await render(<PlanRoute />);
    expect(getByText('No trip planned yet')).toBeTruthy();
  });
});

describe('plan safety banner', () => {
  beforeEach(() => {
    jest.mocked(router.replace).mockClear();
    jest.mocked(router.push).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows no advisory data yet beyond the advisory window', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(beyondWindowAnswers()) });
    const { getByTestId, getByText } = await render(<PlanRoute />);
    expect(getByTestId('safety-banner-title')).toHaveTextContent(
      'No advisory data yet',
    );
    expect(
      getByText('Some of your dates are beyond the advisory window. Check again closer to your trip.'),
    ).toBeTruthy();
    expect(getByTestId('safety-banner')).toBeTruthy();
  });

  it('shows all stops clear for a trip inside the window', async () => {
    const near = nearTodayAnswers({ places: ['hunza'] });
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(near) });
    const { getByTestId } = await render(<PlanRoute />);
    expect(getByTestId('safety-banner-title')).toHaveTextContent(
      'All stops clear',
    );
  });

  it('shows one stop needs attention for the Naran rain advisory', async () => {
    const near = nearTodayAnswers({ places: ['naran'] });
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(near) });
    const { getByTestId, getByText } = await render(<PlanRoute />);
    expect(getByTestId('safety-banner-title')).toHaveTextContent(
      '1 stop needs attention',
    );
    expect(
      getByText('Heavy rain expected near Naran. Your plan is still fine.'),
    ).toBeTruthy();
  });
});

describe('plan timeline', () => {
  beforeEach(() => {
    jest.mocked(router.replace).mockClear();
    jest.mocked(router.push).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows a stop card per place with hotel, drive and day cost', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(beyondWindowAnswers()) });
    const { getByTestId, getByText, getAllByText } = await render(
      <PlanRoute />,
    );
    expect(getByTestId('timeline-stop-hunza')).toBeTruthy();
    expect(getByTestId('timeline-stop-skardu')).toBeTruthy();
    expect(getByText("Eagle's Nest Hotel")).toBeTruthy();
    expect(getByText('Concordia Motel Baltistan')).toBeTruthy();
    expect(
      getByText('15 hr drive · 620 km from Islamabad'),
    ).toBeTruthy();
    expect(getByText('7.5 hr drive · 295 km from Hunza')).toBeTruthy();
    expect(getByText('PKR 16,000–25,500 a day')).toBeTruthy();
    expect(getByText('PKR 13,500–19,250 a day')).toBeTruthy();
    // Both December stops are past the advisory window, so both
    // dots are grey, never green.
    expect(getAllByText('No data yet')).toHaveLength(2);
    expect(getAllByText('Plan B ready')).toHaveLength(2);
  });

  it('tapping a stop opens its detail screen', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(ANSWERS) });
    const { getByTestId } = await render(<PlanRoute />);
    await fireEvent.press(getByTestId('timeline-stop-skardu'));
    expect(jest.mocked(router.push)).toHaveBeenCalledWith({
      pathname: '/stop-detail',
      params: {
        answers: tripSetupAnswersToParam(ANSWERS),
        stop: '1',
        hotelBand: 'mid',
      },
    });
  });

  it('the map toggle shows the route with pins joined by the legs', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(ANSWERS) });
    const { getByTestId, getByText, queryByTestId } = await render(
      <PlanRoute />,
    );
    await fireEvent.press(getByTestId('view-toggle-map'));
    expect(getByTestId('route-map')).toBeTruthy();
    expect(getByText('Start in Islamabad')).toBeTruthy();
    expect(getByTestId('route-pin-hunza')).toBeTruthy();
    expect(getByTestId('route-pin-skardu')).toBeTruthy();
    expect(
      getByText('15 hr drive · 620 km from Islamabad'),
    ).toBeTruthy();
    // Toggling back shows the timeline again.
    await fireEvent.press(getByTestId('view-toggle-timeline'));
    expect(queryByTestId('route-map')).toBeNull();
    expect(getByTestId('timeline-stop-hunza')).toBeTruthy();
  });

  it('says which places did not fit a short trip', async () => {
    const short = {
      ...ANSWERS,
      startDate: '2026-12-12',
      endDate: '2026-12-12',
      places: ['hunza', 'skardu', 'gilgit'] as TripSetupAnswers['places'],
    };
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(short) });
    const { getByTestId, getByText } = await render(<PlanRoute />);
    expect(getByTestId('timeline-stop-hunza')).toBeTruthy();
    expect(
      getByText(
        'Your trip is short for 3 places, so Skardu, Gilgit did not fit. Add more days to see them all.',
      ),
    ).toBeTruthy();
  });

  it('without dates it says the day-by-day plan needs dates', async () => {
    const noDates = { ...ANSWERS, startDate: null, endDate: null };
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(noDates) });
    const { getByText } = await render(<PlanRoute />);
    expect(
      getByText('Pick dates to see your day-by-day plan.'),
    ).toBeTruthy();
  });
});

describe('plan budget bar', () => {
  beforeEach(() => {
    jest.mocked(router.replace).mockClear();
    jest.mocked(router.push).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the trip total range against the budget', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ answers: tripSetupAnswersToParam(ANSWERS) });
    const { getByTestId } = await render(<PlanRoute />);
    expect(getByTestId('budget-total')).toHaveTextContent(
      'PKR 75,000–115,000',
    );
    // The low end alone is past the 60,000 budget.
    expect(getByTestId('budget-verdict')).toHaveTextContent('Over budget');
  });
});
