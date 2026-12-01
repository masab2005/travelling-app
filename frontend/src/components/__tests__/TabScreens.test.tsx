import { useEffect, useRef } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import Alerts from '../../../app/(tabs)/alerts';
import MyTrips from '../../../app/(tabs)/my-trips';
import Settings from '../../../app/(tabs)/settings';
import type { SavedTripRecord } from '../../types/trip';
import { useTrips } from '../../store/TripContext';
import { AuthProvider, useAuth } from '../../store/AuthContext';

jest.mock('expo-router', () => ({
  __esModule: true,
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

jest.mock('../../store/TripContext', () => ({
  __esModule: true,
  useTrips: jest.fn(),
}));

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

function SignInForSettings() {
  const { signIn } = useAuth();
  const hasSignedIn = useRef(false);

  useEffect(() => {
    if (!hasSignedIn.current) {
      hasSignedIn.current = true;
      signIn('demo');
    }
  }, [signIn]);

  return null;
}

const SAVED_TRIP: SavedTripRecord = {
  id: 'trip-live-hunza',
  ownerId: 'demo',
  createdAt: '2026-11-30T12:00:00.000Z',
  hotelBand: 'mid',
  answers: {
    city: 'Islamabad',
    startDate: '2026-12-12',
    endDate: '2026-12-16',
    places: ['hunza'],
    interests: ['nature'],
    budgetPkr: 60000,
    travelers: 2,
    priority: 'cheap',
  },
};

function tripStore(trips: SavedTripRecord[] = []): ReturnType<typeof useTrips> {
  return {
    status: 'ready',
    errorMessage: null,
    isSignedIn: true,
    trips,
    getTripById: (tripId) => trips.find((trip) => trip.id === tripId),
    createTrip: async () => {
      throw new Error('Not used in this test.');
    },
    retry: async () => {},
  };
}

async function renderSignedInSettings() {
  return render(
    <AuthProvider>
      <SignInForSettings />
      <Settings />
    </AuthProvider>,
  );
}

describe('tab screens', () => {
  beforeEach(() => {
    jest.mocked(useTrips).mockReturnValue(tripStore([SAVED_TRIP]));
  });

  it('shows a saved trip on My trips and opens its plan', async () => {
    jest.mocked(router.push).mockClear();
    const { getByTestId, getByText } = await render(<MyTrips />);
    expect(getByTestId('my-trips-list')).toBeTruthy();
    expect(getByTestId('trip-card-trip-live-hunza')).toBeTruthy();
    expect(getByText('Hunza')).toBeTruthy();
    await fireEvent.press(getByTestId('trip-card-trip-live-hunza'));
    expect(jest.mocked(router.push)).toHaveBeenCalledWith({
      pathname: '/plan',
      params: { tripId: 'trip-live-hunza' },
    });
  });

  it('offers trip setup when there are no saved trips', async () => {
    jest.mocked(useTrips).mockReturnValue(tripStore());
    jest.mocked(router.push).mockClear();
    const { getByTestId, getByText } = await render(<MyTrips />);
    expect(getByText('No trips saved yet')).toBeTruthy();
    await fireEvent.press(getByTestId('my-trips-plan-button'));
    expect(jest.mocked(router.push)).toHaveBeenCalledWith('/trip-setup');
  });

  it('shows the bundled advisory on Alerts with a mock-data disclaimer', async () => {
    const { getByTestId, getByText } = await render(<Alerts />);
    expect(getByTestId('alerts-list')).toBeTruthy();
    expect(getByTestId('alert-card-mock-naran-rain')).toBeTruthy();
    expect(getByText('Heavy rain')).toBeTruthy();
    expect(getByText('Naran')).toBeTruthy();
    expect(
      getByText('Demo advisories only—not live NDMA or PMD warnings.'),
    ).toBeTruthy();
  });

  it('shows account settings, defaults, notifications and about details', async () => {
    const { getByText, getByTestId } = await renderSignedInSettings();
    expect(getByText('Demo traveller')).toBeTruthy();
    expect(getByText('demo@safesafar.app')).toBeTruthy();
    expect(getByTestId('settings-edit-account')).toBeTruthy();
    expect(getByTestId('priority-cheap').props.accessibilityState.checked).toBe(
      true,
    );
    expect(getByTestId('safety-alerts-switch').props.value).toBe(true);
    expect(
      getByText('Recommended to stay informed about your trips.'),
    ).toBeTruthy();
    expect(
      getByText(
        'Alerts come from official NDMA and PMD advisories. They are guidance, not a guarantee. Always check road conditions before you travel.',
      ),
    ).toBeTruthy();
    expect(getByText('Advisories last checked: today, 8:00 am')).toBeTruthy();
    expect(getByText('Version 1.0.0')).toBeTruthy();
    expect(
      getByText('Preview only: advisory data is mock data, not a live feed.'),
    ).toBeTruthy();
  });

  it('updates trip priority and safety-alert preference', async () => {
    const { getByTestId } = await renderSignedInSettings();
    await fireEvent.press(getByTestId('priority-interests'));
    expect(
      getByTestId('priority-interests').props.accessibilityState.checked,
    ).toBe(true);

    await fireEvent(getByTestId('safety-alerts-switch'), 'valueChange', false);
    expect(getByTestId('safety-alerts-switch').props.value).toBe(false);
  });

  it('edits the signed-in account name and email', async () => {
    const { getByLabelText, getByTestId, getByText, queryByTestId } =
      await renderSignedInSettings();
    await fireEvent.press(getByTestId('settings-edit-account'));
    await fireEvent.changeText(getByLabelText('Name'), 'Demo Explorer');
    await fireEvent.changeText(
      getByLabelText('Email'),
      'explorer@safesafar.app',
    );
    await fireEvent.press(getByTestId('save-account'));

    expect(getByText('Demo Explorer')).toBeTruthy();
    expect(getByText('explorer@safesafar.app')).toBeTruthy();
    expect(queryByTestId('edit-account-modal')).toBeNull();
  });

  it('logs out and returns to login', async () => {
    jest.mocked(router.replace).mockClear();
    const { getByTestId, getByText } = await renderSignedInSettings();
    await fireEvent.press(getByTestId('settings-logout'));
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/login');
    expect(getByText('No signed-in account')).toBeTruthy();
  });

  it('requires confirmation before deleting the signed-in account', async () => {
    jest.mocked(router.replace).mockClear();
    const { getByTestId, getByText, queryByTestId } =
      await renderSignedInSettings();
    await fireEvent.press(getByTestId('settings-delete-account'));
    expect(getByTestId('delete-account-modal')).toBeTruthy();
    expect(getByText('Demo traveller')).toBeTruthy();

    await fireEvent.press(getByTestId('cancel-delete-account'));
    expect(queryByTestId('delete-account-modal')).toBeNull();
    expect(getByText('Demo traveller')).toBeTruthy();

    await fireEvent.press(getByTestId('settings-delete-account'));
    await fireEvent.press(getByTestId('confirm-delete-account'));
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/login');
    expect(getByText('No signed-in account')).toBeTruthy();
  });
});
