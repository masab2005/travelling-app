import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { isHotelBand } from '../data/hotels';
import type { HotelBand } from '../data/hotels';
import type { SavedTripRecord } from '../types/trip';
import type { TripSetupAnswers } from '../types/trip-setup';
import { parseTripSetupAnswers } from '../utils/trip-setup';

const STORAGE_KEY = 'safesafar.saved-trips.v1';

type StoredTrips = Record<string, SavedTripRecord[]>;
type LoadStatus = 'loading' | 'ready' | 'error';

type TripContextValue = {
  status: LoadStatus;
  errorMessage: string | null;
  isSignedIn: boolean;
  trips: SavedTripRecord[];
  getTripById: (tripId: string) => SavedTripRecord | undefined;
  createTrip: (
    answers: TripSetupAnswers,
    hotelBand: HotelBand,
  ) => Promise<SavedTripRecord>;
  retry: () => Promise<void>;
};

const TripContext = createContext<TripContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseStoredTrip(
  value: unknown,
  ownerId: string,
): SavedTripRecord | null {
  if (!isRecord(value)) {
    return null;
  }
  const { id, createdAt, answers: rawAnswers } = value;
  const hotelBand = value.hotelBand ?? 'mid';
  if (
    typeof id !== 'string' ||
    id.length === 0 ||
    value.ownerId !== ownerId ||
    typeof createdAt !== 'string' ||
    Number.isNaN(Date.parse(createdAt)) ||
    !isHotelBand(hotelBand)
  ) {
    return null;
  }
  const serializedAnswers = JSON.stringify(rawAnswers);
  if (serializedAnswers === undefined) {
    return null;
  }
  const answers = parseTripSetupAnswers(serializedAnswers);
  if (answers === null || !isCompleteTrip(answers)) {
    return null;
  }
  return { id, ownerId, createdAt, hotelBand, answers };
}

function parseStoredTrips(serialized: string | null): StoredTrips {
  if (serialized === null) {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized) as unknown;
  } catch {
    throw new Error('Saved trips could not be read. Please try again.');
  }
  if (!isRecord(parsed)) {
    throw new Error('Saved trips could not be read. Please try again.');
  }

  const result: StoredTrips = {};
  for (const [ownerId, rawTrips] of Object.entries(parsed)) {
    if (
      ownerId.length === 0 ||
      !Array.isArray(rawTrips) ||
      !rawTrips.every((trip) => parseStoredTrip(trip, ownerId) !== null)
    ) {
      throw new Error('Saved trips could not be read. Please try again.');
    }
    result[ownerId] = rawTrips.map((trip) => {
      const parsedTrip = parseStoredTrip(trip, ownerId);
      if (parsedTrip === null) {
        throw new Error('Saved trips could not be read. Please try again.');
      }
      return parsedTrip;
    });
  }
  return result;
}

async function readStoredTrips(): Promise<StoredTrips> {
  return parseStoredTrips(await AsyncStorage.getItem(STORAGE_KEY));
}

function isCompleteTrip(answers: TripSetupAnswers): boolean {
  return (
    answers.city !== null &&
    answers.startDate !== null &&
    answers.endDate !== null &&
    answers.endDate >= answers.startDate &&
    answers.places.length > 0 &&
    answers.interests.length > 0 &&
    answers.priority !== null
  );
}

function createTripId(): string {
  return `trip-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function TripProvider({ children }: { children: ReactNode }) {
  const { currentUser, sessionStatus } = useAuth();
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [storedTrips, setStoredTrips] = useState<StoredTrips>({});
  const storedTripsRef = useRef<StoredTrips | null>(null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    void readStoredTrips()
      .then((next) => {
        if (!active) {
          return;
        }
        storedTripsRef.current = next;
        setStoredTrips(next);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        console.error('Failed to load saved trips.', error);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Saved trips could not be loaded. Please try again.',
        );
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const retry = useCallback(async () => {
    setStatus('loading');
    setErrorMessage(null);
    storedTripsRef.current = null;
    try {
      const next = await readStoredTrips();
      storedTripsRef.current = next;
      setStoredTrips(next);
      setStatus('ready');
    } catch (error) {
      console.error('Failed to load saved trips.', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Saved trips could not be loaded. Please try again.',
      );
      setStatus('error');
    }
  }, []);

  const createTrip = useCallback(
    (answers: TripSetupAnswers, hotelBand: HotelBand) => {
      if (currentUser === null) {
        return Promise.reject(
          new Error('Sign in before saving a trip.'),
        );
      }
      if (!isCompleteTrip(answers)) {
        return Promise.reject(
          new Error('Complete every trip setup step before saving.'),
        );
      }

      const trip: SavedTripRecord = {
        id: createTripId(),
        ownerId: currentUser.id,
        createdAt: new Date().toISOString(),
        hotelBand,
        answers,
      };
      const operation = writeQueueRef.current.then(async () => {
        const current = storedTripsRef.current;
        if (current === null) {
          throw new Error('Saved trips are still loading. Please try again.');
        }
        const next: StoredTrips = {
          ...current,
          [currentUser.id]: [trip, ...(current[currentUser.id] ?? [])],
        };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        storedTripsRef.current = next;
        setStoredTrips(next);
        return trip;
      });
      writeQueueRef.current = operation.then(
        () => undefined,
        () => undefined,
      );
      return operation;
    },
    [currentUser],
  );

  const trips = useMemo(
    () =>
      status === 'ready' &&
      sessionStatus === 'ready' &&
      currentUser !== null
        ? (storedTrips[currentUser.id] ?? [])
        : [],
    [status, storedTrips, currentUser, sessionStatus],
  );
  const contextStatus =
    status === 'ready' && sessionStatus === 'loading' ? 'loading' : status;
  const value = useMemo<TripContextValue>(
    () => ({
      status: contextStatus,
      errorMessage,
      trips,
      isSignedIn: currentUser !== null,
      getTripById: (tripId) => trips.find((trip) => trip.id === tripId),
      createTrip,
      retry,
    }),
    [contextStatus, errorMessage, trips, currentUser, createTrip, retry],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrips(): TripContextValue {
  const value = useContext(TripContext);
  if (value === null) {
    throw new Error('useTrips must be used inside TripProvider.');
  }
  return value;
}
