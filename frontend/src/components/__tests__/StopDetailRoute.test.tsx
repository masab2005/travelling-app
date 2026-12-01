import { fireEvent, render } from '@testing-library/react-native';import {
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
import type { TripSetupAnswers } from '../../types/trip-setup';
import StopDetailRoute from '../../../app/stop-detail';

// The router is mocked with fresh jest functions created inside
// the factory: the factory cannot reference variables from this
// file, so the mocked router is read back through the import
// above and asserted on with jest.mocked.
jest.mock('expo-router', () => ({
  __esModule: true,
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

// Dates near today, so the trip sits inside the 14-day advisory
// window whatever day the tests run.
function nearTodayAnswers(
  overrides: Partial<TripSetupAnswers>,
): TripSetupAnswers {
  const todayIso = toIsoDate(new Date());
  return {
    city: 'Islamabad',
    startDate: addDaysIso(todayIso, 2),
    endDate: addDaysIso(todayIso, 4),
    places: ['naran'],
    interests: ['nature', 'relaxation'],
    budgetPkr: 60000,
    travelers: 2,
    priority: 'cheap',
    ...overrides,
  };
}

describe('stop detail', () => {
  beforeEach(() => {
    jest.mocked(router.replace).mockClear();
    jest.mocked(router.back).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the Naran stop with its safety reason, activities, hotel and costs', async () => {
    const answers = nearTodayAnswers({});
    jest.mocked(useLocalSearchParams).mockReturnValue({
      answers: tripSetupAnswersToParam(answers),
      stop: '0',
    });
    const { getByTestId, getByText, getAllByText } = await render(
      <StopDetailRoute />,
    );
    expect(getByTestId('stop-detail-heading')).toHaveTextContent('Naran');
    // The lozenge holds an icon glyph as well as the word, so
    // the word is asserted as text, not as the whole content.
    expect(getByTestId('stop-detail-safety')).toBeTruthy();
    expect(getByText('Watch')).toBeTruthy();
    // The yellow advisory sentence and the mock source line.
    expect(
      getByText('Heavy rain expected near Naran. Your plan is still fine.'),
    ).toBeTruthy();
    expect(getByText('Source: Demo advisory (mock data)')).toBeTruthy();
    expect(getByTestId('stop-detail-planb')).toBeTruthy();
    expect(getByText('Plan B ready')).toBeTruthy();
    // Activities matching nature and relaxation.
    expect(getByText('Batakundi')).toBeTruthy();
    expect(getByText('Lulusar Lake')).toBeTruthy();
    // The named hotel and its nightly range. The same range
    // appears twice by arithmetic: the nightly rate, and the
    // hotel share for 2 travellers over 2 nights in 1 room.
    expect(getByText('Pine Park Hotel')).toBeTruthy();
    expect(getAllByText('PKR 8,000–18,000')).toHaveLength(2);
    // The drive in from Islamabad: the From row names the city,
    // so the drive row is the time and distance.
    expect(getByText('6.5 hr · 270 km')).toBeTruthy();
  });

  it('shows a safe stop with no advisories covering it', async () => {
    const answers = nearTodayAnswers({ places: ['hunza'] });
    jest.mocked(useLocalSearchParams).mockReturnValue({
      answers: tripSetupAnswersToParam(answers),
      stop: '0',
    });
    const { getByTestId, getByText } = await render(<StopDetailRoute />);
    expect(getByTestId('stop-detail-heading')).toHaveTextContent('Hunza');
    expect(getByTestId('stop-detail-safety')).toBeTruthy();
    expect(getByText('Safe')).toBeTruthy();
    expect(getByText('No advisories cover these dates.')).toBeTruthy();
    expect(getByText("Eagle's Nest Hotel")).toBeTruthy();
  });

  it('a 1 day activity reads as a full day and a blank fee as not listed', async () => {
    const answers = nearTodayAnswers({ places: ['swat'] });
    jest.mocked(useLocalSearchParams).mockReturnValue({
      answers: tripSetupAnswersToParam(answers),
      stop: '0',
    });
    const { getByText } = await render(<StopDetailRoute />);
    expect(getByText('Miandam Valley')).toBeTruthy();
    expect(getByText('Full day · Fee not listed')).toBeTruthy();
  });

  it('back goes to the plan', async () => {
    const answers = nearTodayAnswers({});
    jest.mocked(useLocalSearchParams).mockReturnValue({
      answers: tripSetupAnswersToParam(answers),
      stop: '0',
    });
    const { getByTestId } = await render(<StopDetailRoute />);
    await fireEvent.press(getByTestId('stop-detail-back-to-plan-button'));
    expect(jest.mocked(router.back)).toHaveBeenCalled();
  });

  it('an index that is not on the trip shows stop not found', async () => {
    const answers = nearTodayAnswers({});
    jest.mocked(useLocalSearchParams).mockReturnValue({
      answers: tripSetupAnswersToParam(answers),
      stop: '9',
    });
    const { getByTestId, getByText } = await render(<StopDetailRoute />);
    expect(getByText('Stop not found')).toBeTruthy();
    await fireEvent.press(getByTestId('stop-detail-empty-back-button'));
    expect(jest.mocked(router.back)).toHaveBeenCalled();
  });

  it('a missing param shows the empty state', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    const { getByTestId, getByText } = await render(<StopDetailRoute />);
    expect(getByText('No trip planned yet')).toBeTruthy();
    await fireEvent.press(getByTestId('stop-detail-empty-plan-button'));
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/trip-setup');
  });
});
