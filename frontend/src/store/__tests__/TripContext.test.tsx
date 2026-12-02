import { act, render, waitFor } from '@testing-library/react-native';
import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { Text } from 'react-native';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SavedTripRecord } from '../../types/trip';
import type { TripSetupAnswers } from '../../types/trip-setup';
import {
  createSavedTrip,
  getSavedTrips,
  updateSavedTrip,
} from '../../services/saved-trips';
import { AuthProvider, useAuth } from '../AuthContext';
import { TripProvider, useTrips } from '../TripContext';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
  },
}));

jest.mock('../../services/saved-trips', () => ({
  __esModule: true,
  getSavedTrips: jest.fn(),
  createSavedTrip: jest.fn(),
  updateSavedTrip: jest.fn(),
}));

const ANSWERS: TripSetupAnswers = {
  city: 'Islamabad',
  startDate: '2026-12-12',
  endDate: '2026-12-16',
  places: ['hunza', 'skardu'],
  interests: ['nature'],
  budgetPkr: 60000,
  travelers: 2,
  priority: 'cheap',
};

const SAVED_TRIP: SavedTripRecord = {
  id: 'demo-trip-hunza-skardu',
  ownerId: 'demo',
  createdAt: '2022-07-19T00:00:00.000Z',
  hotelBand: 'mid',
  answers: ANSWERS,
};

function SignInDemo() {
  const { signIn } = useAuth();
  useEffect(() => {
    signIn('demo');
  }, [signIn]);
  return null;
}

function TripStoreProbe({
  capture,
}: {
  capture: (store: ReturnType<typeof useTrips>) => void;
}) {
  const store = useTrips();
  useEffect(() => {
    capture(store);
  }, [capture, store]);
  return (
    <Text testID="trip-store-state">{`${store.status}:${store.trips.length}`}</Text>
  );
}

async function renderSignedInStore(
  capture: (store: ReturnType<typeof useTrips>) => void,
) {
  return render(
    <AuthProvider>
      <TripProvider>
        <SignInDemo />
        <TripStoreProbe capture={capture} />
      </TripProvider>
    </AuthProvider>,
  );
}

describe('TripContext mock backend', () => {
  beforeEach(() => {
    jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    jest.mocked(getSavedTrips).mockResolvedValue([SAVED_TRIP]);
    jest.mocked(createSavedTrip).mockResolvedValue({
      ...SAVED_TRIP,
      id: 'trip-created',
      hotelBand: 'budget',
    });
    jest.mocked(updateSavedTrip).mockImplementation(
      async (_ownerId, id, answers, hotelBand) => ({
        ...SAVED_TRIP,
        id,
        answers,
        hotelBand,
      }),
    );
  });

  it('loads the signed-in user trips from the JSON backend', async () => {
    let capturedStore: ReturnType<typeof useTrips> | undefined;
    const screen = await renderSignedInStore((store) => {
      capturedStore = store;
    });
    await waitFor(() => {
      expect(screen.getByTestId('trip-store-state')).toHaveTextContent(
        'ready:1',
      );
    });
    expect(jest.mocked(getSavedTrips)).toHaveBeenCalledWith('demo');
    expect(capturedStore?.getTripById(SAVED_TRIP.id)).toEqual(SAVED_TRIP);
  });

  it('creates a trip in the JSON backend and updates the visible list', async () => {
    let capturedStore: ReturnType<typeof useTrips> | undefined;
    const screen = await renderSignedInStore((store) => {
      capturedStore = store;
    });
    await waitFor(() => {
      expect(screen.getByTestId('trip-store-state')).toHaveTextContent(
        'ready:1',
      );
    });
    const store = capturedStore;
    if (store === undefined) {
      throw new Error('Trip store did not initialize.');
    }

    await act(async () => {
      await store.createTrip(ANSWERS, 'budget');
    });

    expect(jest.mocked(createSavedTrip)).toHaveBeenCalledWith(
      'demo',
      ANSWERS,
      'budget',
    );
    expect(screen.getByTestId('trip-store-state')).toHaveTextContent('ready:2');
    expect(capturedStore?.getTripById('trip-created')?.hotelBand).toBe('budget');
  });

  it('updates the same trip after an approved repair', async () => {
    let capturedStore: ReturnType<typeof useTrips> | undefined;
    const screen = await renderSignedInStore((store) => {
      capturedStore = store;
    });
    await waitFor(() => {
      expect(screen.getByTestId('trip-store-state')).toHaveTextContent(
        'ready:1',
      );
    });
    const updatedAnswers: TripSetupAnswers = {
      ...ANSWERS,
      places: ['naran'],
    };
    const store = capturedStore;
    if (store === undefined) {
      throw new Error('Trip store did not initialize.');
    }

    await act(async () => {
      await store.updateTrip(SAVED_TRIP.id, updatedAnswers, 'luxury');
    });

    expect(jest.mocked(updateSavedTrip)).toHaveBeenCalledWith(
      'demo',
      SAVED_TRIP.id,
      updatedAnswers,
      'luxury',
    );
    expect(screen.getByTestId('trip-store-state')).toHaveTextContent('ready:1');
    expect(capturedStore?.getTripById(SAVED_TRIP.id)).toMatchObject({
      answers: updatedAnswers,
      hotelBand: 'luxury',
    });
  });
});
