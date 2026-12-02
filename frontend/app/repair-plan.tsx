import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { theme } from '../src/theme';
import TravelWallpaper from '../src/components/TravelWallpaper';
import EmptyState from '../src/components/EmptyState';
import TripPlanOptions from '../src/components/TripPlanOptions';
import { useDemoTrips } from '../src/hooks/useDemoTrips';
import { useTrips } from '../src/store/TripContext';
import { invalidateDemoTripsCache } from '../src/services/demo-trips';
import { suggestTripRepair } from '../src/utils/repair-trip';

export default function RepairPlan() {
  const params = useLocalSearchParams<{ tripId?: string }>();
  const tripId = typeof params.tripId === 'string' ? params.tripId : null;
  const { state: demoState, refresh: refreshDemo } = useDemoTrips();
  const {
    status: tripsStatus,
    isSignedIn,
    getTripById,
    retry,
    updateTrip,
  } = useTrips();

  const demoTrip = useMemo(
    () =>
      demoState.kind === 'ready'
        ? demoState.response.trips.find((item) => item.trip_id === tripId)
        : undefined,
    [demoState, tripId],
  );
  const savedTrip = tripId === null ? undefined : getTripById(tripId);
  const suggestion = useMemo(
    () =>
      demoTrip !== undefined && savedTrip !== undefined
        ? suggestTripRepair(savedTrip.answers, demoTrip)
        : null,
    [demoTrip, savedTrip],
  );

  if (
    demoState.kind === 'loading' ||
    tripsStatus === 'loading'
  ) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="repair-plan-doodles" />
        <View testID="repair-plan-loading" style={styles.loading}>
          <ActivityIndicator color={theme.colors.brand} />
          <Text style={styles.mutedText}>Finding a better route…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (demoState.kind === 'error' || tripsStatus === 'error') {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="repair-plan-doodles" />
        <EmptyState
          icon="cloud-offline-outline"
          heading="We couldn’t load your trip"
          body="Check your connection and try again."
          actionLabel="Try again"
          onPress={() => {
            void refreshDemo();
            void retry();
          }}
          actionTestID="repair-plan-retry"
        />
      </SafeAreaView>
    );
  }

  if (!isSignedIn) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="repair-plan-doodles" />
        <EmptyState
          icon="person-outline"
          heading="Sign in to update this trip"
          body="Sign in with the account that owns this trip, then choose a new route."
          actionLabel="Sign in"
          onPress={() => router.replace('/login')}
          actionTestID="repair-plan-sign-in"
        />
      </SafeAreaView>
    );
  }

  if (
    demoTrip === undefined ||
    savedTrip === undefined ||
    demoTrip.status === 'safe'
  ) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="repair-plan-doodles" />
        <EmptyState
          testID="repair-plan-unavailable"
          icon="checkmark-circle-outline"
          heading="No route change needed"
          body="This trip has no travel notice affecting its stops."
          actionLabel="Back to alerts"
          onPress={() => router.back()}
          actionTestID="repair-plan-back-button"
        />
      </SafeAreaView>
    );
  }

  if (suggestion === null || suggestion.kind === 'not-needed') {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="repair-plan-doodles" />
        <EmptyState
          icon="checkmark-circle-outline"
          heading="No route change needed"
          body="This trip has no travel notice affecting its stops."
          actionLabel="Back to alerts"
          onPress={() => router.back()}
          actionTestID="repair-plan-back-button"
        />
      </SafeAreaView>
    );
  }

  if (suggestion.kind === 'no-alternatives') {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="repair-plan-doodles" />
        <EmptyState
          icon="map-outline"
          heading="We couldn’t find another route"
          body="The saved travel notice also mentions the other available stops. Try different dates or check for a newer official update."
          actionLabel="Back to trip details"
          onPress={() => router.back()}
          actionTestID="repair-plan-no-alternatives-back"
        />
      </SafeAreaView>
    );
  }

  return (
    <TripPlanOptions
      answers={suggestion.answers}
      mode="repair"
      repairChanges={suggestion.changes}
      repairDateShift={suggestion.dateShift}
      onBack={() => router.back()}
      onApprove={async (hotelBand) => {
        await updateTrip(savedTrip.id, suggestion.answers, hotelBand);
        invalidateDemoTripsCache();
        router.replace({
          pathname: '/plan',
          params: { tripId: savedTrip.id },
        });
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space150,
  },
  mutedText: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
});
