import { act, fireEvent, render } from '@testing-library/react-native';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { router } from 'expo-router';
import { theme } from '../../theme';
import { DESTINATIONS } from '../../data/destinations';
import {
  EMPTY_TRIP_SETUP_ANSWERS,
  START_CITIES,
} from '../../types/trip-setup';
import { monthLabel, toIsoDate } from '../../utils/date';
import TripSetupRoute from '../../../app/trip-setup';

// Reanimated is a native animation library: under Jest it is
// replaced with a plain stand-in, as in TabBar.test.tsx. The band's
// progress fill animates with a shared value; the stand-in runs the
// style function once, so the structure and the accessible progress
// value are testable, and the real animation is judged on a phone.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    View: require('react-native').View,
  },
  useSharedValue: (initial: number) => ({ value: initial }),
  useAnimatedStyle: (fn: () => object) => fn(),
  useReducedMotion: () => false,
  withTiming: (value: number) => value,
  withDelay: (_delay: number, animation: unknown) => animation,
}));

// The router is mocked with fresh jest functions created inside the
// factory: the factory cannot reference variables from this file,
// so the mocked router is read back through the import above and
// asserted on with jest.mocked.
jest.mock('expo-router', () => ({
  __esModule: true,
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

jest.mock('../../store/TripContext', () => ({
  __esModule: true,
  useTrips: jest.fn(() => ({
    createTrip: jest.fn(async () => ({ id: 'trip-created' })),
  })),
}));

// Picks a city through the dropdown, as a user would.
// The city list lives in a bottom sheet, which is declared as a modal
// view. Everything outside a modal is correctly inaccessible to a
// screen reader while it is open, and the testing library honours
// that, so queries inside the sheet opt into hidden elements. The
// element is only hidden from the accessibility tree, not removed:
// pressing it still runs its handler, which is what a user does.
const pickCity = async (
  getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
  city: string,
) => {
  await fireEvent.press(getByTestId('city-dropdown-field'));
  await fireEvent.press(
    getByTestId(`city-option-${city.toLowerCase()}`, {
      includeHiddenElements: true,
    }),
  );
};

// In this testing-library version fireEvent is async: every call must
// be awaited, or the state update it triggers has not flushed yet
// when the next line asserts.
describe('trip setup wizard, step 1', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows Step 1 of 6 with the progress filled 1 of 6', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    expect(getByText('Step 1 of 6')).toBeTruthy();
    expect(getByTestId('wizard-progress-track').props.accessibilityValue).toEqual({
      min: 1,
      max: 6,
      now: 1,
      text: 'Step 1 of 6',
    });
  });

  it('opens the dropdown and lists the 10 cities in order', async () => {
    const { getByTestId, getAllByTestId, getByText } = await render(
      <TripSetupRoute />,
    );
    expect(() => getByTestId('city-options')).toThrow();
    await fireEvent.press(getByTestId('city-dropdown-field'));
    const options = getAllByTestId(/^city-option-/, {
      includeHiddenElements: true,
    });
    expect(options).toHaveLength(10);
    expect(options.map((option) => option.props.testID)).toEqual(
      START_CITIES.map((city) => `city-option-${city.toLowerCase()}`),
    );
    expect(
      getByText('Islamabad', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      getByText('Gujranwala', { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it('picking a city shows it and enables Next', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <TripSetupRoute />,
    );
    await pickCity(getByTestId, 'Lahore');
    expect(getByText('Lahore')).toBeTruthy();
    expect(queryByTestId('city-option-lahore')).toBeNull();
    const next = getByTestId('wizard-next-button');
    expect(next.props.accessibilityState).toEqual({ disabled: false });
    expect(next).toHaveStyle({
      backgroundColor: theme.colors.backgroundBrandBold,
    });
  });

  it('Next is grey and disabled before a city is picked', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    const next = getByTestId('wizard-next-button');
    expect(next.props.accessibilityState).toEqual({ disabled: true });
    expect(next).toHaveStyle({
      backgroundColor: theme.wizard.nextDisabledBackground,
    });
    await fireEvent.press(next);
    expect(getByText('Step 1 of 6')).toBeTruthy();
  });

  it('the back arrow returns to Home', async () => {
    const { getByTestId } = await render(<TripSetupRoute />);
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(jest.mocked(router.back)).toHaveBeenCalledTimes(1);
  });

  it('Next after picking a city opens step 2', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('When are you going?')).toBeTruthy();
    expect(getByText('Step 2 of 6')).toBeTruthy();
    expect(getByTestId('wizard-progress-track').props.accessibilityValue).toEqual({
      min: 1,
      max: 6,
      now: 2,
      text: 'Step 2 of 6',
    });
  });

  it('back on step 2 returns to step 1 with the city kept', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await pickCity(getByTestId, 'Quetta');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 1 of 6')).toBeTruthy();
    expect(getByText('Quetta')).toBeTruthy();
  });
});

describe('trip setup wizard, step 2', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Picks a city and goes to step 2, as a user would.
  const goToStep2 = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
  ) => {
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
  };

  // The target month is the next month from today, so the tests
  // work whatever day they run on. Day 12 and day 16 of that
  // month make a 5-day trip.
  const targetMonth = () => {
    const now = new Date();
    return now.getMonth() === 11
      ? { year: now.getFullYear() + 1, month: 0 }
      : { year: now.getFullYear(), month: now.getMonth() + 1 };
  };

  const targetIso = (day: number) => {
    const { year, month } = targetMonth();
    return toIsoDate(new Date(year, month, day));
  };

  const pickRange = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
    startDay: number,
    endDay: number,
  ) => {
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(startDay)}`));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(endDay)}`));
  };

  it('shows the calendar with the current month and a disabled back month', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep2(getByTestId);
    expect(getByText('When are you going?')).toBeTruthy();
    const now = new Date();
    expect(getByText(monthLabel(now.getFullYear(), now.getMonth()))).toBeTruthy();
    const prev = getByTestId('calendar-prev-month');
    expect(prev.props.accessibilityState).toEqual({ disabled: true });
  });

  it('the next month button moves the calendar forward and back', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep2(getByTestId);
    const { year, month } = targetMonth();
    await fireEvent.press(getByTestId('calendar-next-month'));
    expect(getByText(monthLabel(year, month))).toBeTruthy();
    await fireEvent.press(getByTestId('calendar-prev-month'));
    const now = new Date();
    expect(getByText(monthLabel(now.getFullYear(), now.getMonth()))).toBeTruthy();
  });

  it('picking a start date then an end date shows "5 days" and enables Next', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <TripSetupRoute />,
    );
    await goToStep2(getByTestId);
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(12)}`));
    // Only the start is picked: no trip length yet.
    expect(queryByTestId('trip-length')).toBeNull();
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(16)}`));
    expect(getByText('5 days')).toBeTruthy();
    const next = getByTestId('wizard-next-button');
    expect(next.props.accessibilityState).toEqual({ disabled: false });
    expect(next).toHaveStyle({
      backgroundColor: theme.colors.backgroundBrandBold,
    });
  });

  it('Next is grey and disabled until both dates are picked', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep2(getByTestId);
    const next = getByTestId('wizard-next-button');
    expect(next.props.accessibilityState).toEqual({ disabled: true });
    expect(next).toHaveStyle({
      backgroundColor: theme.wizard.nextDisabledBackground,
    });
    await fireEvent.press(next);
    expect(getByText('Step 2 of 6')).toBeTruthy();
    // One date only is still not enough.
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(12)}`));
    expect(getByTestId('wizard-next-button').props.accessibilityState).toEqual(
      { disabled: true },
    );
  });

  it('back to step 1 keeps the city and returning keeps the dates', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await pickCity(getByTestId, 'Quetta');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    expect(getByText('5 days')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 1 of 6')).toBeTruthy();
    expect(getByText('Quetta')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 2 of 6')).toBeTruthy();
    expect(getByText('5 days')).toBeTruthy();
  });

  it('dates before today cannot be picked', async () => {
    const { getByTestId, queryByTestId } = await render(<TripSetupRoute />);
    await goToStep2(getByTestId);
    const now = new Date();
    // A day in the current month that is already past, if there is
    // one; on the 1st of the month there is none, and the boundary
    // is today itself, which must be enabled.
    const pastDay = now.getDate() - 1;
    if (pastDay >= 1) {
      const pastIso = toIsoDate(
        new Date(now.getFullYear(), now.getMonth(), pastDay),
      );
      const cell = getByTestId(`calendar-day-${pastIso}`);
      expect(cell.props.accessibilityState).toEqual({
        disabled: true,
        selected: false,
      });
      await fireEvent.press(cell);
      expect(queryByTestId('trip-length')).toBeNull();
    } else {
      const todayIso = toIsoDate(now);
      const cell = getByTestId(`calendar-day-${todayIso}`);
      expect(cell.props.accessibilityState).toEqual({
        disabled: false,
        selected: false,
      });
    }
  });

  it('tapping a date before the start resets the start', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <TripSetupRoute />,
    );
    await goToStep2(getByTestId);
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(16)}`));
    expect(queryByTestId('trip-length')).toBeNull();
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(12)}`));
    // The start moved to the 12th; still no end, so no length yet.
    expect(queryByTestId('trip-length')).toBeNull();
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(20)}`));
    expect(getByText('9 days')).toBeTruthy();
  });

  it('Next on step 2 opens step 3 with the 9 destination cards', async () => {
    const { getByTestId, getByText, getAllByTestId } = await render(
      <TripSetupRoute />,
    );
    await goToStep2(getByTestId);
    await pickRange(getByTestId, 12, 16);
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Where do you want to go?')).toBeTruthy();
    expect(getByText('Step 3 of 6')).toBeTruthy();
    expect(getByTestId('wizard-progress-track').props.accessibilityValue).toEqual({
      min: 1,
      max: 6,
      now: 3,
      text: 'Step 3 of 6',
    });
    expect(getAllByTestId(/^destination-card-/)).toHaveLength(9);
  });
});

describe('trip setup wizard, step 3', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Picks a city and dates, then goes to step 3, as a user would.
  const goToStep3 = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
  ) => {
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    await fireEvent.press(getByTestId('wizard-next-button'));
  };

  // Same next-month helpers as the step 2 block: day 12 and day 16
  // of next month make a 5-day trip.
  const targetMonth = () => {
    const now = new Date();
    return now.getMonth() === 11
      ? { year: now.getFullYear() + 1, month: 0 }
      : { year: now.getFullYear(), month: now.getMonth() + 1 };
  };

  const targetIso = (day: number) => {
    const { year, month } = targetMonth();
    return toIsoDate(new Date(year, month, day));
  };

  const pickRange = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
    startDay: number,
    endDay: number,
  ) => {
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(startDay)}`));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(endDay)}`));
  };

  it('shows the 9 destination cards with the right names in order', async () => {
    const { getByTestId, getAllByTestId, getByText } = await render(
      <TripSetupRoute />,
    );
    await goToStep3(getByTestId);
    expect(getByText('Where do you want to go?')).toBeTruthy();
    expect(getByTestId('suggest-for-me')).toBeTruthy();
    const cards = getAllByTestId(/^destination-card-/);
    expect(cards).toHaveLength(9);
    expect(cards.map((card) => card.props.testID)).toEqual(
      DESTINATIONS.map(
        (destination) => `destination-card-${destination.id}`,
      ),
    );
    expect(getByText('Hunza')).toBeTruthy();
    expect(getByText('Murree and Galliyat')).toBeTruthy();
    expect(getByText('Neelum Valley')).toBeTruthy();
  });

  it('tapping a card selects it and tapping again deselects it', async () => {
    const { getByTestId, queryByTestId } = await render(<TripSetupRoute />);
    await goToStep3(getByTestId);
    await fireEvent.press(getByTestId('destination-card-hunza'));
    expect(queryByTestId('destination-check-hunza')).not.toBeNull();
    expect(
      getByTestId('destination-card-hunza').props.accessibilityState,
    ).toEqual({ selected: true });
    await fireEvent.press(getByTestId('destination-card-hunza'));
    expect(queryByTestId('destination-check-hunza')).toBeNull();
    expect(
      getByTestId('destination-card-hunza').props.accessibilityState,
    ).toEqual({ selected: false });
  });

  it('Next is grey until at least one place is picked, then blue', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep3(getByTestId);
    const next = getByTestId('wizard-next-button');
    expect(next.props.accessibilityState).toEqual({ disabled: true });
    expect(next).toHaveStyle({
      backgroundColor: theme.wizard.nextDisabledBackground,
    });
    await fireEvent.press(next);
    expect(getByText('Step 3 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('destination-card-swat'));
    const enabledNext = getByTestId('wizard-next-button');
    expect(enabledNext.props.accessibilityState).toEqual({ disabled: false });
    expect(enabledNext).toHaveStyle({
      backgroundColor: theme.colors.backgroundBrandBold,
    });
  });

  it('Suggest for me selects the 3 cheapest places', async () => {
    const { getByTestId, queryByTestId } = await render(<TripSetupRoute />);
    await goToStep3(getByTestId);
    await fireEvent.press(getByTestId('suggest-for-me'));
    expect(queryByTestId('destination-check-chitral')).not.toBeNull();
    expect(queryByTestId('destination-check-dir')).not.toBeNull();
    expect(queryByTestId('destination-check-swat')).not.toBeNull();
    expect(queryByTestId('destination-check-hunza')).toBeNull();
    expect(queryByTestId('destination-check-skardu')).toBeNull();
    expect(queryByTestId('destination-check-gilgit')).toBeNull();
    expect(queryByTestId('destination-check-naran')).toBeNull();
    expect(queryByTestId('destination-check-murree')).toBeNull();
    expect(queryByTestId('destination-check-neelum')).toBeNull();
    expect(
      getByTestId('wizard-next-button').props.accessibilityState,
    ).toEqual({ disabled: false });
  });

  it('tapping cards after Suggest for me changes the selection', async () => {
    const { getByTestId, queryByTestId } = await render(<TripSetupRoute />);
    await goToStep3(getByTestId);
    await fireEvent.press(getByTestId('suggest-for-me'));
    await fireEvent.press(getByTestId('destination-card-chitral'));
    expect(queryByTestId('destination-check-chitral')).toBeNull();
    await fireEvent.press(getByTestId('destination-card-hunza'));
    expect(queryByTestId('destination-check-hunza')).not.toBeNull();
  });

  it('Next on step 3 opens step 4 with the interest chips', async () => {
    const { getByTestId, getByText, getAllByTestId } = await render(
      <TripSetupRoute />,
    );
    await goToStep3(getByTestId);
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('What do you enjoy?')).toBeTruthy();
    expect(getByText('Step 4 of 6')).toBeTruthy();
    expect(getByTestId('wizard-progress-track').props.accessibilityValue).toEqual({
      min: 1,
      max: 6,
      now: 4,
      text: 'Step 4 of 6',
    });
    expect(getAllByTestId(/^interest-chip-/)).toHaveLength(6);
  });

  it('back keeps the dates and city, and returning keeps the places', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <TripSetupRoute />,
    );
    await pickCity(getByTestId, 'Quetta');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    expect(getByText('5 days')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('destination-card-skardu'));
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 2 of 6')).toBeTruthy();
    expect(getByText('5 days')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 1 of 6')).toBeTruthy();
    expect(getByText('Quetta')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 2 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 3 of 6')).toBeTruthy();
    expect(queryByTestId('destination-check-hunza')).not.toBeNull();
    expect(queryByTestId('destination-check-skardu')).not.toBeNull();
  });
});

describe('trip setup wizard, step 4', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Picks a city, dates and a place, then goes to step 4, as a
  // user would.
  const goToStep4 = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
  ) => {
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('wizard-next-button'));
  };

  // Same next-month helpers as the step 2 block: day 12 and day 16
  // of next month make a 5-day trip.
  const targetMonth = () => {
    const now = new Date();
    return now.getMonth() === 11
      ? { year: now.getFullYear() + 1, month: 0 }
      : { year: now.getFullYear(), month: now.getMonth() + 1 };
  };

  const targetIso = (day: number) => {
    const { year, month } = targetMonth();
    return toIsoDate(new Date(year, month, day));
  };

  const pickRange = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
    startDay: number,
    endDay: number,
  ) => {
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(startDay)}`));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(endDay)}`));
  };

  const INTEREST_CHIP_IDS = [
    'interest-chip-nature',
    'interest-chip-adventure',
    'interest-chip-culture',
    'interest-chip-relaxation',
    'interest-chip-food',
    'interest-chip-trekking',
  ];

  it('shows the six interest chips with the right labels in order', async () => {
    const { getByTestId, getAllByTestId, getByText } = await render(
      <TripSetupRoute />,
    );
    await goToStep4(getByTestId);
    expect(getByText('What do you enjoy?')).toBeTruthy();
    const chips = getAllByTestId(/^interest-chip-/);
    expect(chips).toHaveLength(6);
    expect(chips.map((chip) => chip.props.testID)).toEqual(
      INTEREST_CHIP_IDS,
    );
    expect(getByText('Nature')).toBeTruthy();
    expect(getByText('Adventure')).toBeTruthy();
    expect(getByText('Culture')).toBeTruthy();
    expect(getByText('Relaxation')).toBeTruthy();
    expect(getByText('Food')).toBeTruthy();
    expect(getByText('Trekking')).toBeTruthy();
  });

  it('tapping a chip selects it and tapping again deselects it', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep4(getByTestId);
    expect(
      getByTestId('interest-chip-nature').props.accessibilityState,
    ).toEqual({ selected: false });
    expect(getByText('Nature')).toHaveStyle({ color: theme.colors.text });
    await fireEvent.press(getByTestId('interest-chip-nature'));
    expect(
      getByTestId('interest-chip-nature').props.accessibilityState,
    ).toEqual({ selected: true });
    expect(getByText('Nature')).toHaveStyle({
      color: theme.colors.textInverse,
    });
    await fireEvent.press(getByTestId('interest-chip-nature'));
    expect(
      getByTestId('interest-chip-nature').props.accessibilityState,
    ).toEqual({ selected: false });
    expect(getByText('Nature')).toHaveStyle({ color: theme.colors.text });
  });

  it('Next is grey until at least one interest is picked, then blue', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep4(getByTestId);
    const next = getByTestId('wizard-next-button');
    expect(next.props.accessibilityState).toEqual({ disabled: true });
    expect(next).toHaveStyle({
      backgroundColor: theme.wizard.nextDisabledBackground,
    });
    await fireEvent.press(next);
    expect(getByText('Step 4 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('interest-chip-food'));
    const enabledNext = getByTestId('wizard-next-button');
    expect(enabledNext.props.accessibilityState).toEqual({ disabled: false });
    expect(enabledNext).toHaveStyle({
      backgroundColor: theme.colors.backgroundBrandBold,
    });
    // Deselecting the only pick turns Next grey again.
    await fireEvent.press(getByTestId('interest-chip-food'));
    expect(
      getByTestId('wizard-next-button').props.accessibilityState,
    ).toEqual({ disabled: true });
  });

  it('Next on step 4 opens step 5 with the budget slider', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep4(getByTestId);
    await fireEvent.press(getByTestId('interest-chip-trekking'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Budget and group')).toBeTruthy();
    expect(getByText('Step 5 of 6')).toBeTruthy();
    expect(getByTestId('wizard-progress-track').props.accessibilityValue).toEqual({
      min: 1,
      max: 6,
      now: 5,
      text: 'Step 5 of 6',
    });
    // The default budget is PKR 60,000 over the 5-day trip.
    expect(getByText('About PKR 12,000 per day')).toBeTruthy();
  });

  it('back keeps the places and returning keeps the interests', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <TripSetupRoute />,
    );
    await pickCity(getByTestId, 'Quetta');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    expect(getByText('5 days')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('destination-card-skardu'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('interest-chip-nature'));
    await fireEvent.press(getByTestId('interest-chip-food'));
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 3 of 6')).toBeTruthy();
    expect(queryByTestId('destination-check-hunza')).not.toBeNull();
    expect(queryByTestId('destination-check-skardu')).not.toBeNull();
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 2 of 6')).toBeTruthy();
    expect(getByText('5 days')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 1 of 6')).toBeTruthy();
    expect(getByText('Quetta')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 2 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 3 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 4 of 6')).toBeTruthy();
    expect(
      getByTestId('interest-chip-nature').props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      getByTestId('interest-chip-food').props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      getByTestId('interest-chip-culture').props.accessibilityState,
    ).toEqual({ selected: false });
  });
});

describe('trip setup wizard, step 5', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Picks a city, dates, a place and an interest, then goes to
  // step 5, as a user would.
  const goToStep5 = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
  ) => {
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('interest-chip-nature'));
    await fireEvent.press(getByTestId('wizard-next-button'));
  };

  // Same next-month helpers as the step 2 block: day 12 and day 16
  // of next month make a 5-day trip.
  const targetMonth = () => {
    const now = new Date();
    return now.getMonth() === 11
      ? { year: now.getFullYear() + 1, month: 0 }
      : { year: now.getFullYear(), month: now.getMonth() + 1 };
  };

  const targetIso = (day: number) => {
    const { year, month } = targetMonth();
    return toIsoDate(new Date(year, month, day));
  };

  const pickRange = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
    startDay: number,
    endDay: number,
  ) => {
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(startDay)}`));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(endDay)}`));
  };

  // Sets the slider to a value by faking its measured width and
  // then moving to a position on the track, as a tap or drag
  // would. The track is 300 wide in the test, so the middle of
  // it is PKR 255,000, the right end is PKR 500,000 and the left
  // end is PKR 10,000.
  const slideBudgetTo = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
    locationX: number,
  ) => {
    const slider = getByTestId('budget-slider');
    await fireEvent.layout(slider, { width: 300 });
    await fireEvent(slider, 'responderMove', {
      nativeEvent: { locationX },
    });
  };

  it('shows the default budget and per-day line, and Next is enabled from the start', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep5(getByTestId);
    expect(getByText('Budget and group')).toBeTruthy();
    expect(getByText('PKR 60,000')).toBeTruthy();
    // The default budget over the 5-day trip from step 2.
    expect(getByText('About PKR 12,000 per day')).toBeTruthy();
    expect(getByTestId('travelers-count').props.children).toBe(1);
    const next = getByTestId('wizard-next-button');
    expect(next.props.accessibilityState).toEqual({ disabled: false });
    expect(next).toHaveStyle({
      backgroundColor: theme.colors.backgroundBrandBold,
    });
  });

  it('sliding the budget updates the per-day line with the right math', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep5(getByTestId);
    await slideBudgetTo(getByTestId, 150);
    expect(getByText('PKR 255,000')).toBeTruthy();
    expect(getByText('About PKR 51,000 per day')).toBeTruthy();
    await slideBudgetTo(getByTestId, 300);
    expect(getByText('PKR 500,000')).toBeTruthy();
    expect(getByText('About PKR 100,000 per day')).toBeTruthy();
    await slideBudgetTo(getByTestId, 0);
    expect(getByText('PKR 10,000')).toBeTruthy();
    expect(getByText('About PKR 2,000 per day')).toBeTruthy();
  });

  it('the slider increment and decrement actions move it one step', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep5(getByTestId);
    const slider = getByTestId('budget-slider');
    await fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(getByText('PKR 65,000')).toBeTruthy();
    expect(getByText('About PKR 13,000 per day')).toBeTruthy();
    await fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(getByText('PKR 60,000')).toBeTruthy();
  });

  it('the travelers counter goes up and down and stops at 1 and 10', async () => {
    const { getByTestId } = await render(<TripSetupRoute />);
    await goToStep5(getByTestId);
    const count = () => getByTestId('travelers-count').props.children;
    expect(count()).toBe(1);
    expect(getByTestId('travelers-minus').props.accessibilityState).toEqual(
      { disabled: true },
    );
    await fireEvent.press(getByTestId('travelers-minus'));
    expect(count()).toBe(1);
    await fireEvent.press(getByTestId('travelers-plus'));
    expect(count()).toBe(2);
    await fireEvent.press(getByTestId('travelers-minus'));
    expect(count()).toBe(1);
    for (let i = 0; i < 9; i += 1) {
      await fireEvent.press(getByTestId('travelers-plus'));
    }
    expect(count()).toBe(10);
    expect(getByTestId('travelers-plus').props.accessibilityState).toEqual(
      { disabled: true },
    );
    await fireEvent.press(getByTestId('travelers-plus'));
    expect(count()).toBe(10);
  });

  it('back keeps the interests and returning keeps the budget and traveler count', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep5(getByTestId);
    await slideBudgetTo(getByTestId, 150);
    expect(getByText('About PKR 51,000 per day')).toBeTruthy();
    await fireEvent.press(getByTestId('travelers-plus'));
    await fireEvent.press(getByTestId('travelers-plus'));
    expect(getByTestId('travelers-count').props.children).toBe(3);
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 4 of 6')).toBeTruthy();
    expect(
      getByTestId('interest-chip-nature').props.accessibilityState,
    ).toEqual({ selected: true });
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 5 of 6')).toBeTruthy();
    expect(getByText('PKR 255,000')).toBeTruthy();
    expect(getByText('About PKR 51,000 per day')).toBeTruthy();
    expect(getByTestId('travelers-count').props.children).toBe(3);
  });

  it('Next on step 5 opens step 6 with the priority cards', async () => {
    const { getByTestId, getByText, getAllByTestId } = await render(
      <TripSetupRoute />,
    );
    await goToStep5(getByTestId);
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('What matters most?')).toBeTruthy();
    expect(getByText('Step 6 of 6')).toBeTruthy();
    expect(getByTestId('wizard-progress-track').props.accessibilityValue).toEqual({
      min: 1,
      max: 6,
      now: 6,
      text: 'Step 6 of 6',
    });
    expect(getAllByTestId(/^priority-card-/)).toHaveLength(3);
  });
});

describe('trip setup wizard, step 6', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
    jest.mocked(router.replace).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Picks a city, dates, a place, an interest, then goes to
  // step 6, as a user would.
  const goToStep6 = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
  ) => {
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('interest-chip-nature'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('wizard-next-button'));
  };

  // Same next-month helpers as the step 2 block: day 12 and day 16
  // of next month make a 5-day trip.
  const targetMonth = () => {
    const now = new Date();
    return now.getMonth() === 11
      ? { year: now.getFullYear() + 1, month: 0 }
      : { year: now.getFullYear(), month: now.getMonth() + 1 };
  };

  const targetIso = (day: number) => {
    const { year, month } = targetMonth();
    return toIsoDate(new Date(year, month, day));
  };

  const pickRange = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
    startDay: number,
    endDay: number,
  ) => {
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(startDay)}`));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(endDay)}`));
  };

  it('shows the three priority cards with the exact labels', async () => {
    const { getByTestId, getAllByTestId, getByText } = await render(
      <TripSetupRoute />,
    );
    await goToStep6(getByTestId);
    expect(
      getByText('What matters most?'),
    ).toBeTruthy();
    expect(
      getByText("If a road is blocked, we'll protect this first."),
    ).toBeTruthy();
    const cards = getAllByTestId(/^priority-card-/);
    expect(cards).toHaveLength(3);
    expect(cards.map((card) => card.props.testID)).toEqual([
      'priority-card-cheap',
      'priority-card-interests',
      'priority-card-close',
    ]);
    expect(getByText('Keep it cheap')).toBeTruthy();
    expect(getByText('Keep my interests')).toBeTruthy();
    expect(getByText('Keep my plan close to the original')).toBeTruthy();
  });

  it('tapping a card picks it and only it', async () => {
    const { getByTestId, queryByTestId } = await render(<TripSetupRoute />);
    await goToStep6(getByTestId);
    await fireEvent.press(getByTestId('priority-card-cheap'));
    expect(queryByTestId('priority-check-cheap')).not.toBeNull();
    expect(
      getByTestId('priority-card-cheap').props.accessibilityState,
    ).toEqual({ selected: true });
    await fireEvent.press(getByTestId('priority-card-interests'));
    expect(queryByTestId('priority-check-interests')).not.toBeNull();
    expect(queryByTestId('priority-check-cheap')).toBeNull();
    expect(
      getByTestId('priority-card-interests').props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      getByTestId('priority-card-close').props.accessibilityState,
    ).toEqual({ selected: false });
  });

  it('the button says "See my plan" and is grey until a priority is picked', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToStep6(getByTestId);
    const next = getByTestId('wizard-next-button');
    expect(getByText('See my plan')).toBeTruthy();
    expect(next.props.accessibilityState).toEqual({ disabled: true });
    expect(next).toHaveStyle({
      backgroundColor: theme.wizard.nextDisabledBackground,
    });
    await fireEvent.press(next);
    expect(getByText('Step 6 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('priority-card-close'));
    const enabledNext = getByTestId('wizard-next-button');
    expect(enabledNext.props.accessibilityState).toEqual({ disabled: false });
    expect(enabledNext).toHaveStyle({
      backgroundColor: theme.colors.backgroundBrandBold,
    });
    expect(getByText('See my plan')).toBeTruthy();
  });

  it('back keeps the budget and traveler count, and returning keeps the priority', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('interest-chip-nature'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 5 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('travelers-plus'));
    await fireEvent.press(getByTestId('travelers-plus'));
    expect(getByTestId('travelers-count').props.children).toBe(3);
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 6 of 6')).toBeTruthy();
    await fireEvent.press(getByTestId('priority-card-cheap'));
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 5 of 6')).toBeTruthy();
    expect(getByTestId('travelers-count').props.children).toBe(3);
    await fireEvent.press(getByTestId('wizard-next-button'));
    expect(getByText('Step 6 of 6')).toBeTruthy();
    expect(
      getByTestId('priority-card-cheap').props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      getByTestId('priority-card-interests').props.accessibilityState,
    ).toEqual({ selected: false });
  });
});

describe('trip setup wizard, loading screen', () => {
  beforeEach(() => {
    jest.mocked(router.back).mockClear();
    jest.mocked(router.replace).mockClear();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // Picks a city, dates, a place, an interest and a priority,
  // then presses "See my plan", as a user would.
  const goToLoading = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
  ) => {
    await pickCity(getByTestId, 'Islamabad');
    await fireEvent.press(getByTestId('wizard-next-button'));
    await pickRange(getByTestId, 12, 16);
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('destination-card-hunza'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('interest-chip-nature'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('wizard-next-button'));
    await fireEvent.press(getByTestId('priority-card-cheap'));
    await fireEvent.press(getByTestId('wizard-next-button'));
  };

  // Same next-month helpers as the step 2 block: day 12 and day 16
  // of next month make a 5-day trip.
  const targetMonth = () => {
    const now = new Date();
    return now.getMonth() === 11
      ? { year: now.getFullYear() + 1, month: 0 }
      : { year: now.getFullYear(), month: now.getMonth() + 1 };
  };

  const targetIso = (day: number) => {
    const { year, month } = targetMonth();
    return toIsoDate(new Date(year, month, day));
  };

  const pickRange = async (
    getByTestId: Awaited<ReturnType<typeof render>>['getByTestId'],
    startDay: number,
    endDay: number,
  ) => {
    await fireEvent.press(getByTestId('calendar-next-month'));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(startDay)}`));
    await fireEvent.press(getByTestId(`calendar-day-${targetIso(endDay)}`));
  };

  it('"See my plan" opens the loading screen with the first message', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <TripSetupRoute />,
    );
    await goToLoading(getByTestId);
    expect(getByText("Checking today's advisories...")).toBeTruthy();
    expect(getByTestId('auth-spinner')).toBeTruthy();
    // The loading screen has no Next button.
    expect(queryByTestId('wizard-next-button')).toBeNull();
  });

  it('shows collapsed plan options and saves only after explicit approval', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <TripSetupRoute />,
    );
    await goToLoading(getByTestId);
    await act(async () => {
      jest.advanceTimersByTime(900);
    });
    expect(getByText('Finding safe places...')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(800);
    });
    expect(getByText('Working out costs...')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(800);
    });
    expect(getByText('Choose your trip plan')).toBeTruthy();
    expect(getByTestId('plan-option-recommended-badge')).toBeTruthy();
    expect(queryByTestId('plan-option-details-budget')).toBeNull();
    expect(queryByTestId('plan-option-details-mid')).toBeNull();
    expect(queryByTestId('plan-option-details-luxury')).toBeNull();
    expect(jest.mocked(router.replace)).not.toHaveBeenCalled();

    await fireEvent.press(getByTestId('plan-option-toggle-budget'));
    expect(getByTestId('plan-option-details-budget')).toBeTruthy();
    expect(getByText('Tourist Cottage')).toBeTruthy();
    await fireEvent.press(getByTestId('plan-option-select-budget'));
    await fireEvent.press(getByTestId('plan-options-approve'));

    expect(jest.mocked(router.replace)).toHaveBeenCalledTimes(1);
    const call = jest.mocked(router.replace).mock.calls[0][0] as {
      pathname: string;
      params: { tripId: string };
    };
    expect(call.pathname).toBe('/plan');
    expect(call.params.tripId).toBe('trip-created');
  });

  it('back during loading returns to step 6 with the priority kept', async () => {
    const { getByTestId, getByText } = await render(<TripSetupRoute />);
    await goToLoading(getByTestId);
    await fireEvent.press(getByTestId('wizard-back-button'));
    expect(getByText('Step 6 of 6')).toBeTruthy();
    expect(
      getByTestId('priority-card-cheap').props.accessibilityState,
    ).toEqual({ selected: true });
    // The loading timers were cleared: the plan must not open.
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(jest.mocked(router.replace)).not.toHaveBeenCalled();
    expect(getByText('Step 6 of 6')).toBeTruthy();
  });
});

describe('trip setup answers', () => {
  it('starts empty, with one traveller and nothing picked', () => {
    expect(EMPTY_TRIP_SETUP_ANSWERS).toEqual({
      city: null,
      startDate: null,
      endDate: null,
      places: [],
      interests: [],
      budgetPkr: 60000,
      travelers: 1,
      priority: null,
    });
  });
});
