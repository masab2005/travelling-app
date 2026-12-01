import { router } from 'expo-router';
import HomeScreen from '../../src/components/HomeScreen';
import { useTrips } from '../../src/store/TripContext';
import { toSavedTripCard } from '../../src/utils/saved-trip';

// Thin route: the screen lives in HomeScreen so it can be tested
// without the router. Home has one action, planning a trip, which
// opens the setup flow outside the tab group. Settings, My trips and
// Alerts are not wired here: the bottom tab bar already owns them.
export default function Home() {
  const { status, errorMessage, trips, retry } = useTrips();
  return (
    <HomeScreen
      trips={trips.map((trip) => toSavedTripCard(trip))}
      tripsLoading={status === 'loading'}
      tripError={status === 'error' ? errorMessage : null}
      onRetryTrips={() => void retry()}
      onOpenTrip={(tripId) =>
        router.push({ pathname: '/plan', params: { tripId } })
      }
      onPlanTrip={() => router.push('/trip-setup')}
    />
  );
}
