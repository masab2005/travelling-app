import { router } from 'expo-router';
import HomeScreen from '../../src/components/HomeScreen';
import { useDemoTrips } from '../../src/hooks/useDemoTrips';
import { useTrips } from '../../src/store/TripContext';
import { toSavedTripCard } from '../../src/utils/saved-trip';

export default function Home() {
  const { status, errorMessage, trips, retry } = useTrips();
  const demo = useDemoTrips();
  const demoTrips = demo.state.kind === 'ready' ? demo.state.response.trips : [];

  return (
    <HomeScreen
      trips={trips.map((trip) => toSavedTripCard(trip))}
      tripsLoading={status === 'loading'}
      tripError={status === 'error' ? errorMessage : null}
      onRetryTrips={() => void retry()}
      onOpenTrip={(tripId) => router.push({ pathname: '/plan', params: { tripId } })}
      onPlanTrip={() => router.push('/trip-setup')}
      onViewTrips={() => router.navigate('/(tabs)/my-trips')}
      onViewAlerts={() => router.navigate('/(tabs)/alerts')}
      demoTrips={demoTrips}
      demoTripsLoading={demo.state.kind === 'loading'}
      demoTripsError={demo.state.kind === 'error' ? demo.state.message : null}
      onRetryDemoTrips={() => void demo.refresh()}
      onOpenAlert={(tripId) => router.push({ pathname: '/alert-detail', params: { tripId } })}
    />
  );
}
