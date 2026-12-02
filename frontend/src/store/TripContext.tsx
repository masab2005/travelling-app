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
import type { HotelBand } from '../data/hotels';
import type { SavedTripRecord } from '../types/trip';
import type { TripSetupAnswers } from '../types/trip-setup';
import {
  createSavedTrip,
  getSavedTrips,
  updateSavedTrip,
} from '../services/saved-trips';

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
  updateTrip: (
    tripId: string,
    answers: TripSetupAnswers,
    hotelBand: HotelBand,
  ) => Promise<SavedTripRecord>;
  retry: () => Promise<void>;
};

const TripContext = createContext<TripContextValue | null>(null);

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

function reportLoadError(error: unknown): string {
  console.error('Failed to load saved trips from the mock backend.', error);
  return 'We couldn’t load your saved trips. Check your connection and try again.';
}

export function TripProvider({ children }: { children: ReactNode }) {
  const { currentUser, sessionStatus } = useAuth();
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [trips, setTrips] = useState<SavedTripRecord[]>([]);
  const [loadedOwnerId, setLoadedOwnerId] = useState<string | null>(null);
  const requestId = useRef(0);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const ownerId = currentUser?.id ?? null;

  const loadTrips = useCallback(async (ownerId: string) => {
    const activeRequest = ++requestId.current;
    setStatus('loading');
    setErrorMessage(null);
    try {
      const nextTrips = await getSavedTrips(ownerId);
      if (requestId.current === activeRequest) {
        setTrips(nextTrips);
        setLoadedOwnerId(ownerId);
        setStatus('ready');
      }
    } catch (error) {
      if (requestId.current === activeRequest) {
        setLoadedOwnerId(ownerId);
        setErrorMessage(reportLoadError(error));
        setStatus('error');
      }
    }
  }, []);

  useEffect(() => {
    if (sessionStatus === 'loading' || ownerId === null) {
      requestId.current += 1;
      return;
    }
    const activeRequest = ++requestId.current;
    void getSavedTrips(ownerId)
      .then((nextTrips) => {
        if (requestId.current === activeRequest) {
          setTrips(nextTrips);
          setLoadedOwnerId(ownerId);
          setErrorMessage(null);
          setStatus('ready');
        }
      })
      .catch((error: unknown) => {
        if (requestId.current === activeRequest) {
          setLoadedOwnerId(ownerId);
          setErrorMessage(reportLoadError(error));
          setStatus('error');
        }
      });
    return () => {
      if (requestId.current === activeRequest) {
        requestId.current += 1;
      }
    };
  }, [sessionStatus, ownerId]);

  const retry = useCallback(async () => {
    if (currentUser === null) {
      return;
    }
    await loadTrips(currentUser.id);
  }, [currentUser, loadTrips]);

  const createTrip = useCallback(
    (answers: TripSetupAnswers, hotelBand: HotelBand) => {
      if (currentUser === null) {
        return Promise.reject(new Error('Sign in before saving a trip.'));
      }
      if (!isCompleteTrip(answers)) {
        return Promise.reject(
          new Error('Complete every trip setup step before saving.'),
        );
      }

      const operation = writeQueueRef.current.then(async () => {
        const trip = await createSavedTrip(currentUser.id, answers, hotelBand);
        if (loadedOwnerId === currentUser.id) {
          setTrips((currentTrips) => [trip, ...currentTrips]);
        }
        return trip;
      });
      writeQueueRef.current = operation.then(
        () => undefined,
        () => undefined,
      );
      return operation;
    },
    [currentUser, loadedOwnerId],
  );

  const updateTrip = useCallback(
    (tripId: string, answers: TripSetupAnswers, hotelBand: HotelBand) => {
      if (currentUser === null) {
        return Promise.reject(new Error('Sign in before updating a trip.'));
      }
      if (!isCompleteTrip(answers)) {
        return Promise.reject(new Error('The updated trip details are incomplete.'));
      }
      if (!trips.some((trip) => trip.id === tripId)) {
        return Promise.reject(new Error('This trip is no longer available.'));
      }

      const operation = writeQueueRef.current.then(async () => {
        const updatedTrip = await updateSavedTrip(
          currentUser.id,
          tripId,
          answers,
          hotelBand,
        );
        if (loadedOwnerId === currentUser.id) {
          setTrips((currentTrips) =>
            currentTrips.map((trip) =>
              trip.id === updatedTrip.id ? updatedTrip : trip,
            ),
          );
        }
        return updatedTrip;
      });
      writeQueueRef.current = operation.then(
        () => undefined,
        () => undefined,
      );
      return operation;
    },
    [currentUser, trips, loadedOwnerId],
  );

  const userTrips = useMemo(
    () => (ownerId !== null && loadedOwnerId === ownerId ? trips : []),
    [ownerId, loadedOwnerId, trips],
  );
  const contextStatus: LoadStatus =
    sessionStatus === 'loading'
      ? 'loading'
      : ownerId === null
        ? 'ready'
        : loadedOwnerId === ownerId
          ? status
          : 'loading';
  const contextError =
    ownerId !== null && loadedOwnerId === ownerId
      ? errorMessage
      : null;
  const value = useMemo<TripContextValue>(
    () => ({
      status: contextStatus,
      errorMessage: contextError,
      trips: userTrips,
      isSignedIn: currentUser !== null,
      getTripById: (tripId) => userTrips.find((trip) => trip.id === tripId),
      createTrip,
      updateTrip,
      retry,
    }),
    [
      contextStatus,
      contextError,
      userTrips,
      currentUser,
      createTrip,
      updateTrip,
      retry,
    ],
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
