import { act, render, waitFor } from '@testing-library/react-native';
import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { Text } from 'react-native';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SavedTripRecord } from '../../types/trip';
import type { TripSetupAnswers } from '../../types/trip-setup';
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

const SESSION_STORAGE_KEY = 'safesafar.mock-session.v1';
const TRIPS_STORAGE_KEY = 'safesafar.saved-trips.v1';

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
  signIn = true,
) {
  return render(
    <AuthProvider>
      <TripProvider>
        {signIn ? <SignInDemo /> : null}
        <TripStoreProbe capture={capture} />
      </TripProvider>
    </AuthProvider>,
  );
}

describe('TripContext persistence', () => {
  let storedValues: Record<string, string>;

  beforeEach(() => {
    storedValues = {};
    jest.mocked(AsyncStorage.getItem).mockImplementation(
      async (key) => storedValues[key] ?? null,
    );
    jest.mocked(AsyncStorage.setItem).mockImplementation(
      async (key, value) => {
        storedValues[key] = value;
      },
    );
    jest.mocked(AsyncStorage.removeItem).mockImplementation(
      async (key) => {
        delete storedValues[key];
      },
    );
  });

  it('saves a trip for the signed-in user and reloads it from local storage', async () => {
    storedValues[TRIPS_STORAGE_KEY] = JSON.stringify({
      demo: [
        {
          id: 'trip-legacy',
          ownerId: 'demo',
          createdAt: '2026-11-29T12:00:00.000Z',
          answers: ANSWERS,
        },
      ],
    });
    let capturedStore: ReturnType<typeof useTrips> | undefined;
    const capture = (store: ReturnType<typeof useTrips>) => {
      capturedStore = store;
    };
    const getCapturedStore = () => capturedStore;
    const firstMount = await renderSignedInStore(capture);
    await waitFor(() => {
      expect(firstMount.getByTestId('trip-store-state')).toHaveTextContent(
        'ready:1',
      );
    });

    const storeBeforeSave = getCapturedStore();
    if (storeBeforeSave === undefined) {
      throw new Error('Trip store did not initialize.');
    }
    let createdTrip: SavedTripRecord | undefined;
    await act(async () => {
      createdTrip = await storeBeforeSave.createTrip(ANSWERS, 'budget');
    });
    expect(createdTrip).toBeDefined();
    expect(storedValues[TRIPS_STORAGE_KEY]).toBeDefined();
    expect(storedValues[SESSION_STORAGE_KEY]).toBe('demo');
    firstMount.unmount();

    capturedStore = undefined;
    const secondMount = await renderSignedInStore(capture, false);
    await waitFor(() => {
      expect(secondMount.getByTestId('trip-store-state')).toHaveTextContent(
        'ready:2',
      );
    });
    const storeAfterReload = getCapturedStore();
    if (createdTrip === undefined || storeAfterReload === undefined) {
      throw new Error('Saved trip did not reload.');
    }
    expect(storeAfterReload.getTripById(createdTrip.id)?.answers).toEqual(
      ANSWERS,
    );
    expect(storeAfterReload.getTripById(createdTrip.id)?.hotelBand).toBe(
      'budget',
    );
    expect(storeAfterReload.getTripById('trip-legacy')?.hotelBand).toBe('mid');
  });
});
