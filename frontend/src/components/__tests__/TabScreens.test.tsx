import { useEffect, useRef } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import Alerts from '../../../app/(tabs)/alerts';
import AlertDetail from '../../../app/alert-detail';
import MyTrips from '../../../app/(tabs)/my-trips';
import RepairPlan from '../../../app/repair-plan';
import Settings from '../../../app/(tabs)/settings';
import {
  getDemoTrips,
  invalidateDemoTripsCache,
} from '../../services/demo-trips';
import type {
  DemoTripsResponse,
  DestinationAssessment,
} from '../../services/demo-trips';
import type { HotelBand } from '../../data/hotels';
import type { SavedTripRecord } from '../../types/trip';
import type { TripSetupAnswers } from '../../types/trip-setup';
import { useTrips } from '../../store/TripContext';
import { AuthProvider, useAuth } from '../../store/AuthContext';

jest.mock('expo-router', () => ({
  __esModule: true,
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({
    tripId: 'demo-trip-hunza-skardu',
  })),
}));

jest.mock('../../store/TripContext', () => ({
  __esModule: true,
  useTrips: jest.fn(),
}));

jest.mock('../../services/demo-trips', () => ({
  __esModule: true,
  getDemoTrips: jest.fn(),
  invalidateDemoTripsCache: jest.fn(),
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

const DEMO_SAVED_TRIP: SavedTripRecord = {
  ...SAVED_TRIP,
  id: 'demo-trip-hunza-skardu',
  createdAt: '2022-07-19T00:00:00.000Z',
  answers: {
    city: 'Islamabad',
    startDate: '2022-07-22',
    endDate: '2022-07-24',
    places: ['hunza', 'skardu'],
    interests: ['nature'],
    budgetPkr: 60000,
    travelers: 2,
    priority: 'cheap',
  },
};

const SAFE_DESTINATION: DestinationAssessment = {
  status: 'safe',
  reason: 'No matching travel notice.',
  evidence: [],
};

function availableStatuses(
  overrides: Record<string, DestinationAssessment>,
): Record<string, DestinationAssessment> {
  return {
    hunza: SAFE_DESTINATION,
    skardu: SAFE_DESTINATION,
    gilgit: SAFE_DESTINATION,
    naran: SAFE_DESTINATION,
    swat: SAFE_DESTINATION,
    murree_galliyat: SAFE_DESTINATION,
    chitral: SAFE_DESTINATION,
    dir: SAFE_DESTINATION,
    neelum_valley: SAFE_DESTINATION,
    ...overrides,
  };
}

const DEMO_TRIPS: DemoTripsResponse = {
  source: {
    mode: 'demo_replay',
    banner: 'DEMO DATA - SYNTHETIC TRIPS, REAL PDF ANALYSIS - NOT LIVE',
    pdf_filenames: ['landslide.pdf', 'rain.pdf'],
  },
  trips: [
    {
      trip_id: 'demo-trip-hunza-skardu',
      traveler_id: 'demo-user-01',
      trip_name: 'Hunza and Skardu summer trip',
      start_date: '2022-07-22',
      end_date: '2022-07-24',
      destination_ids: ['hunza', 'skardu'],
      status: 'alert',
      destination_statuses: {
        hunza: {
          status: 'alert',
          reason: 'The model classified this as class 2 (red alert).',
          evidence: [
            {
              segment_id: 'landslide-1',
              text: 'Rainfall may trigger landslides in Hunza.',
              predicted_label: 2,
              class2_probability: 0.975,
              uncertain: false,
              hazard_date_range: '2022-07-20 to 2022-07-26',
            },
          ],
        },
        skardu: {
          status: 'alert',
          reason: 'The model classified this as class 2 (red alert).',
          evidence: [],
        },
      },
      available_destination_statuses: availableStatuses({
        hunza: {
          status: 'alert',
          reason: 'Travel could be difficult or unsafe in this area.',
          evidence: [],
        },
        skardu: {
          status: 'alert',
          reason: 'Travel could be difficult or unsafe in this area.',
          evidence: [],
        },
        swat: {
          status: 'caution',
          reason: 'Weather may disrupt travel here.',
          evidence: [],
        },
        chitral: {
          status: 'caution',
          reason: 'Weather may disrupt travel here.',
          evidence: [],
        },
      }),
      pdf_filename: 'landslide.pdf',
      advisory_issue_date: '19 July 2022',
      advisory_hazard_date_range: '2022-07-20 to 2022-07-26',
    },
    {
      trip_id: 'demo-trip-swat-chitral',
      traveler_id: 'demo-user-02',
      trip_name: 'Swat and Chitral getaway',
      start_date: '2022-07-20',
      end_date: '2022-07-23',
      destination_ids: ['swat', 'chitral'],
      status: 'caution',
      destination_statuses: {
        swat: {
          status: 'caution',
          reason: 'The model classified this as class 1 (caution).',
          evidence: [
            {
              segment_id: 'rain-1',
              text: 'Rain is expected in Swat and Chitral.',
              predicted_label: 1,
              class2_probability: 0.017,
              uncertain: false,
              hazard_date_range: '2022-07-20 to 2022-07-26',
            },
          ],
        },
        chitral: {
          status: 'caution',
          reason: 'The model classified this as class 1 (caution).',
          evidence: [],
        },
      },
      available_destination_statuses: availableStatuses({
        swat: {
          status: 'caution',
          reason: 'Weather may disrupt travel here.',
          evidence: [],
        },
        chitral: {
          status: 'caution',
          reason: 'Weather may disrupt travel here.',
          evidence: [],
        },
      }),
      pdf_filename: 'rain.pdf',
      advisory_issue_date: '19 July 2022',
      advisory_hazard_date_range: '2022-07-20 to 2022-07-26',
    },
    {
      trip_id: 'demo-trip-naran',
      traveler_id: 'demo-user-03',
      trip_name: 'Naran autumn visit',
      start_date: '2026-11-24',
      end_date: '2026-11-24',
      destination_ids: ['naran'],
      status: 'safe',
      destination_statuses: {
        naran: {
          status: 'safe',
          reason:
            'No class-1 or class-2 segment covers this destination and date.',
          evidence: [],
        },
      },
      available_destination_statuses: availableStatuses({}),
      pdf_filename: 'empty-advisory.pdf',
      advisory_issue_date: '24 November 2026',
      advisory_hazard_date_range: null,
    },
  ],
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
    updateTrip: async () => {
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
    jest.mocked(getDemoTrips).mockResolvedValue(DEMO_TRIPS);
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

  it('shows only caution and alert trips backed by model evidence on Alerts', async () => {
    jest.mocked(router.push).mockClear();
    const { findByTestId, getByTestId, getByText, getAllByText, queryByTestId, queryByText } =
      await render(<Alerts />);
    expect(await findByTestId('alert-trip-demo-trip-hunza-skardu')).toBeTruthy();
    expect(getByTestId('alert-trip-demo-trip-swat-chitral')).toBeTruthy();
    expect(getByTestId('alerts-list')).toBeTruthy();
    expect(queryByTestId('alert-trip-demo-trip-naran')).toBeNull();
    expect(getAllByText('Alert · Class 2').length).toBeGreaterThan(0);
    expect(getAllByText('Caution · Class 1').length).toBeGreaterThan(0);
    expect(queryByText('Assessment unavailable')).toBeNull();
    expect(getByText('Historical demo · NOT LIVE')).toBeTruthy();
    expect(queryByTestId('reload-demo')).toBeNull();
    expect(getByText('Hunza')).toBeTruthy();
    expect(getByText('22 Jul 2022 – 24 Jul 2022')).toBeTruthy();
    expect(getAllByText('Model excerpt').length).toBeGreaterThan(0);

    await fireEvent.press(getByTestId('alert-trip-demo-trip-hunza-skardu'));
    expect(jest.mocked(router.push)).toHaveBeenCalledWith({
      pathname: '/alert-detail',
      params: { tripId: 'demo-trip-hunza-skardu' },
    });
  });

  it('does not list trips without model evidence as safe or classified', async () => {
    jest.mocked(getDemoTrips).mockResolvedValue({
      ...DEMO_TRIPS,
      trips: [DEMO_TRIPS.trips[2]],
    });
    const { findByTestId, queryByText, queryByTestId } = await render(<Alerts />);
    expect(await findByTestId('alerts-empty')).toBeTruthy();
    expect(queryByTestId('alert-trip-demo-trip-naran')).toBeNull();
    expect(queryByText('Assessment unavailable')).toBeNull();
    expect(
      queryByText(/Missing model evidence does not mean conditions are safe/i),
    ).toBeTruthy();
  });

  it('explains the travel update in plain language and opens trip repair', async () => {
    jest.mocked(router.push).mockClear();
    const { findByTestId, getAllByText, getByTestId, getByText, queryByText } =
      await render(<AlertDetail />);
    expect(await findByTestId('alert-detail-status')).toBeTruthy();
    expect(getByText('Stops to review')).toBeTruthy();
    expect(
      getAllByText('Travel could be difficult or unsafe in this area.'),
    ).toHaveLength(1);
    expect(queryByText(/class 2 probability/i)).toBeNull();
    expect(getByText(/historical demo analysis · NOT LIVE/i)).toBeTruthy();
    expect(
      getByText(
        'Check the latest official road and weather updates before you travel.',
      ),
    ).toBeTruthy();

    await fireEvent.press(getByTestId('alert-repair-button'));
    expect(getByText('Repair my trip')).toBeTruthy();
    expect(jest.mocked(router.push)).toHaveBeenCalledWith({
      pathname: '/repair-plan',
      params: { tripId: 'demo-trip-hunza-skardu' },
    });
  });

  it('saves an updated plan for the same trip and opens its itinerary', async () => {
    const repairedAnswers: TripSetupAnswers = {
      ...DEMO_SAVED_TRIP.answers,
      places: ['dir', 'neelum'],
    };
    const updateTrip = jest.fn(
      async (
        _tripId: string,
        _answers: TripSetupAnswers,
        _hotelBand: HotelBand,
      ): Promise<SavedTripRecord> => ({
        ...DEMO_SAVED_TRIP,
        hotelBand: 'budget',
        answers: repairedAnswers,
      }),
    );
    jest.mocked(useTrips).mockReturnValue({
      ...tripStore([DEMO_SAVED_TRIP]),
      updateTrip,
    });
    jest.mocked(router.replace).mockClear();
    jest.mocked(invalidateDemoTripsCache).mockClear();
    const { findByTestId, getByTestId, getByText } =
      await render(<RepairPlan />);
    expect(await findByTestId('repair-route-changes')).toBeTruthy();
    expect(getByText('Choose your updated trip')).toBeTruthy();
    expect(getByText('Suggested route changes')).toBeTruthy();
    await fireEvent.press(getByTestId('plan-option-toggle-budget'));
    await fireEvent.press(getByTestId('plan-option-select-budget'));
    await fireEvent.press(getByTestId('plan-options-approve'));

    expect(updateTrip).toHaveBeenCalledWith(
      'demo-trip-hunza-skardu',
      expect.objectContaining({ places: ['dir', 'neelum'] }),
      'budget',
    );
    expect(invalidateDemoTripsCache).toHaveBeenCalledTimes(1);
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith({
      pathname: '/plan',
      params: { tripId: 'demo-trip-hunza-skardu' },
    });
  });

  it('offers later dates and all three stay options when every replacement is risky', async () => {
    const alertAssessment = { ...SAFE_DESTINATION, status: 'alert' as const };
    const cautionAssessment = {
      ...SAFE_DESTINATION,
      status: 'caution' as const,
    };
    jest.mocked(getDemoTrips).mockResolvedValue({
      ...DEMO_TRIPS,
      trips: [
        {
          ...DEMO_TRIPS.trips[0],
          available_destination_statuses: availableStatuses({
            hunza: alertAssessment,
            skardu: alertAssessment,
            gilgit: alertAssessment,
            naran: alertAssessment,
            swat: cautionAssessment,
            murree_galliyat: alertAssessment,
            chitral: cautionAssessment,
            dir: alertAssessment,
            neelum_valley: alertAssessment,
          }),
        },
      ],
    });
    const updatedAnswers: TripSetupAnswers = {
      ...DEMO_SAVED_TRIP.answers,
      startDate: '2022-07-27',
      endDate: '2022-07-29',
    };
    const updateTrip = jest.fn(
      async (
        _tripId: string,
        _answers: TripSetupAnswers,
        _hotelBand: HotelBand,
      ): Promise<SavedTripRecord> => ({
        ...DEMO_SAVED_TRIP,
        answers: updatedAnswers,
      }),
    );
    jest.mocked(useTrips).mockReturnValue({
      ...tripStore([DEMO_SAVED_TRIP]),
      updateTrip,
    });

    const { findByTestId, getByTestId, getByText } =
      await render(<RepairPlan />);
    expect(await findByTestId('repair-date-change')).toBeTruthy();
    expect(getByText('Suggested dates: 27 Jul 2022 – 29 Jul 2022')).toBeTruthy();
    expect(getByTestId('plan-option-toggle-budget')).toBeTruthy();
    expect(getByTestId('plan-option-toggle-mid')).toBeTruthy();
    expect(getByTestId('plan-option-toggle-luxury')).toBeTruthy();

    await fireEvent.press(getByTestId('plan-option-toggle-budget'));
    await fireEvent.press(getByTestId('plan-option-select-budget'));
    await fireEvent.press(getByTestId('plan-options-approve'));

    expect(updateTrip).toHaveBeenCalledWith(
      'demo-trip-hunza-skardu',
      expect.objectContaining({
        startDate: '2022-07-27',
        endDate: '2022-07-29',
        places: ['hunza', 'skardu'],
      }),
      'budget',
    );
  });

  it('shows a retry state when the advisory backend is unavailable', async () => {
    jest.mocked(getDemoTrips).mockRejectedValue(
      new Error('Backend is offline.'),
    );
    const { findByTestId, getByText } = await render(<Alerts />);
    expect(await findByTestId('alerts-error')).toBeTruthy();
    expect(
      getByText('We couldn’t load travel updates. Check your connection and try again.'),
    ).toBeTruthy();
  });

  it('shows account settings, defaults, notifications and about details', async () => {
    const { getByText, getByTestId, queryByText } =
      await renderSignedInSettings();
    expect(getByText('Demo traveller')).toBeTruthy();
    expect(getByText('demo@safesafar.app')).toBeTruthy();
    expect(getByTestId('settings-edit-account')).toBeTruthy();
    expect(getByTestId('priority-cheap').props.accessibilityState.checked).toBe(
      true,
    );
    expect(getByTestId('light-mode-switch')).toBeTruthy();
    expect(getByTestId('light-mode-switch').props.accessibilityLabel).toBe('Light mode');
    expect(getByTestId('safety-alerts-switch').props.value).toBe(true);
    expect(
      getByText('Recommended to stay informed about your trips.'),
    ).toBeTruthy();
    expect(
      getByText(
        'Demo alerts use historical sample notices and are not live NDMA or PMD warnings. Verify current official advisories and road conditions before travelling.',
      ),
    ).toBeTruthy();
    expect(getByText('Version 1.0.0')).toBeTruthy();
    expect(queryByText(/not live NDMA or PMD warnings/i)).toBeTruthy();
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
