import { useEffect } from 'react';
import { StyleSheet, View as MockView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { AuthProvider, useAuth } from '../../store/AuthContext';
import { todayLine } from '../../utils/date';
import { SAMPLE_TRIPS } from '../../data/sample-trips';
import HomeScreen from '../HomeScreen';

// Reanimated is a native animation library: under Jest it is
// replaced with a plain stand-in, as in TabBar.test.tsx. The
// stand-in runs the style function once with the shared value as a
// plain object; the real fade is judged on a phone, not here.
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

// In this testing-library version fireEvent is async: every call must
// be awaited, or the state update it triggers has not flushed yet
// when the next line asserts.
describe('HomeScreen', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  // Signs the given test account in, so the greeting can be checked.
  // The sign-in happens in an effect, after the first render.
  const SignIn = ({ userId }: { userId: string }) => {
    const { signIn } = useAuth();
    useEffect(() => {
      signIn(userId);
    }, [signIn, userId]);
    return null;
  };

  const renderScreen = async (
    props: {
      userId?: string;
      trips?: Parameters<typeof HomeScreen>[0]['trips'];
      onOpenTrip?: jest.Mock;
      onPlanTrip?: jest.Mock;
    } = {},
  ) => {
    const onPlanTrip = props.onPlanTrip ?? jest.fn();
    const utils = await render(
      <AuthProvider>
        {props.userId !== undefined ? (
          <SignIn userId={props.userId} />
        ) : null}
        <HomeScreen
          trips={props.trips ?? SAMPLE_TRIPS}
          onOpenTrip={props.onOpenTrip}
          onPlanTrip={onPlanTrip}
        />
      </AuthProvider>,
    );
    return { ...utils, onPlanTrip };
  };

  it('greets the signed-in user by first name', async () => {
    const { getByTestId } = await renderScreen({ userId: 'masab' });
    expect(getByTestId('greeting')).toHaveTextContent('Assalam-o-Alaikum, Muhammad');
  });

  it('greets a visitor in the home workspace before login', async () => {
    const { getByTestId } = await renderScreen();
    expect(getByTestId('greeting')).toHaveTextContent('Assalam-o-Alaikum');
  });

  it('shows the date line', async () => {
    const { getByTestId } = await renderScreen({ userId: 'masab' });
    expect(getByTestId('today-date')).toHaveTextContent(
      todayLine(new Date()),
    );
  });

  // The user asked for Home to stop repeating the navigation: My
  // trips, Alerts and Settings live in the tab bar, so the shortcut
  // circles and the header's account and settings icons were the
  // same destinations a second time. This test is what stops them
  // creeping back in.
  it('does not repeat the destinations that live in the tab bar', async () => {
    const { queryByTestId } = await renderScreen({ userId: 'masab' });
    expect(queryByTestId('settings-button')).toBeNull();
    expect(queryByTestId('avatar', { includeHiddenElements: true })).toBeNull();
    expect(queryByTestId('quick-action-plan')).toBeNull();
    expect(queryByTestId('quick-action-places')).toBeNull();
    expect(queryByTestId('quick-action-trips')).toBeNull();
    expect(queryByTestId('quick-action-alerts')).toBeNull();
  });

  it('shows the current trip photo without rendering other trips', async () => {
    const { getByTestId, queryByTestId } = await renderScreen({
      userId: 'masab',
    });
    expect(
      getByTestId('trip-photo-sample-hunza-skardu', {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    expect(
      queryByTestId('trip-photo-sample-swat-naran', {
        includeHiddenElements: true,
      }),
    ).toBeNull();
  });

  it('shows one current trip and leaves the full list to My trips', async () => {
    const { getByText, getAllByText, getByTestId, queryByTestId } = await renderScreen({
      userId: 'masab',
    });
    expect(getByTestId('current-trip-heading')).toBeTruthy();
    expect(getByTestId('current-trip-card')).toBeTruthy();
    expect(getByTestId('trip-safety-sample-hunza-skardu')).toBeTruthy();
    expect(getByText('Hunza to Skardu')).toBeTruthy();
    expect(getByText('12-18 Dec 2026 · 7 days')).toBeTruthy();
    expect(getAllByText('Safe').length).toBeGreaterThan(0);
    expect(queryByTestId('trip-card-sample-swat-naran')).toBeNull();
    expect(getByTestId('current-trip-heading')).toHaveTextContent('Next planned trip');
    expect(queryByTestId('your-trips-heading')).toBeNull();
    expect(queryByTestId('trips-list')).toBeNull();
  });

  it('opens the current saved trip when its card is pressed', async () => {
    const onOpenTrip = jest.fn();
    const { getByTestId } = await renderScreen({
      userId: 'masab',
      onOpenTrip,
    });
    await fireEvent.press(getByTestId('current-trip-card'));
    expect(onOpenTrip).toHaveBeenCalledWith('sample-hunza-skardu');
  });

  it('shows a designed empty-trip card with the route glyph instead of sample data', async () => {
    const { getByText, getByTestId } = await renderScreen({ trips: [] });
    expect(getByText('No current trip yet')).toBeTruthy();
    expect(getByText('TRIP PLANNER')).toBeTruthy();
    const routeIcon = getByTestId('empty-trip-route-icon', { includeHiddenElements: true });
    const iconStyle = StyleSheet.flatten(routeIcon.props.style);
    expect(iconStyle.backgroundColor).toBeUndefined();
    expect(iconStyle.borderWidth).toBeUndefined();
    expect(getByText('DESTINATION')).toBeTruthy();
    expect(getByText('TRAVEL DATES')).toBeTruthy();
    expect(getByText('ROAD CHECK')).toBeTruthy();
  });

  it('offers a prominent Plan a trip button with the Font Awesome route icon', async () => {
    const { getByText, getByTestId, onPlanTrip } = await renderScreen({
      userId: 'masab',
    });
    expect(getByTestId('home-plan-trip-route-icon').props.accessibilityLabel).toBe('Font Awesome solid route icon');
    await fireEvent.press(getByText('Plan a trip'));
    expect(onPlanTrip).toHaveBeenCalledTimes(1);
  });

  it('places the plan feature before the current trip card', async () => {
    const { getByTestId, toJSON } = await renderScreen({ userId: 'masab' });
    const planButton = getByTestId('home-plan-trip-button');
    const currentTripCard = getByTestId('current-trip-card');
    const order: string[] = [];
    const visit = (node: unknown): void => {
      if (node === null || typeof node !== 'object') {
        return;
      }
      const element = node as {
        props?: { testID?: string; accessibilityLabel?: string };
        children?: unknown[];
      };
      const { testID } = element.props ?? {};
      if (testID !== undefined) {
        order.push(testID);
      }
      for (const child of element.children ?? []) {
        visit(child);
      }
    };
    visit(toJSON());
    expect(order.indexOf(planButton.props.testID)).toBeGreaterThanOrEqual(0);
    expect(order.indexOf(planButton.props.testID)).toBeLessThan(
      order.indexOf(currentTripCard.props.testID),
    );
  });

  it('keeps the plan action available when there is no current trip', async () => {
    const { getByTestId, getByText, queryByTestId, onPlanTrip } =
      await renderScreen({ userId: 'masab', trips: [] });
    expect(getByTestId('current-trip-card')).toBeTruthy();
    expect(getByText('No current trip yet')).toBeTruthy();
    expect(
      getByText(
        'Plan one and SafeSafar checks the roads before you go.',
      ),
    ).toBeTruthy();
    expect(queryByTestId('trip-card-sample-hunza-skardu')).toBeNull();
    await fireEvent.press(getByTestId('home-plan-trip-button'));
    expect(onPlanTrip).toHaveBeenCalledTimes(1);
  });

});
