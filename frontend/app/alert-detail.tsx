import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { theme } from '../src/theme';
import TravelWallpaper from '../src/components/TravelWallpaper';
import AlertDestinationCard from '../src/components/AlertDestinationCard';
import AlertDetailHeader from '../src/components/AlertDetailHeader';
import AlertDetailFooter from '../src/components/AlertDetailFooter';
import EmptyState from '../src/components/EmptyState';
import type {
  DemoTrip,
  DestinationAssessment,
} from '../src/services/demo-trips';
import { alertDestinations, presentedTripStatus } from '../src/utils/advisory-presentation';
import { useDemoTrips } from '../src/hooks/useDemoTrips';

function renderDestination({
  item,
}: {
  item: [string, DestinationAssessment];
}) {
  const [destinationId, assessment] = item;
  return (
    <AlertDestinationCard
      destinationId={destinationId}
      assessment={assessment}
    />
  );
}

function destinationKey(item: [string, DestinationAssessment]): string {
  return item[0];
}

function destinationSeparator() {
  return <View style={styles.destinationGap} />;
}

export default function AlertDetail() {
  const params = useLocalSearchParams<{ tripId?: string }>();
  const tripId = typeof params.tripId === 'string' ? params.tripId : null;
  const { state: screenState, refresh } = useDemoTrips();

  const trip = useMemo<DemoTrip | undefined>(
    () =>
      screenState.kind === 'ready'
        ? screenState.response.trips.find((item) => item.trip_id === tripId)
        : undefined,
    [screenState, tripId],
  );

  if (screenState.kind === 'loading') {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="alert-detail-doodles" />
        <View testID="alert-detail-loading" style={styles.loading}>
          <ActivityIndicator color={theme.colors.brand} />
          <Text style={styles.mutedText}>Loading advisory evidence…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (screenState.kind === 'error') {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="alert-detail-doodles" />
        <View style={styles.emptyScreen}>
          <EmptyState
            icon="cloud-offline-outline"
            heading="Alert details couldn’t load"
            body={screenState.message}
            actionLabel="Try again"
            onPress={() => void refresh()}
            actionTestID="alert-detail-retry"
          />
          <Pressable
            testID="alert-detail-back"
            accessibilityRole="button"
            accessibilityLabel="Back to alerts"
            onPress={() => router.back()}
            style={styles.backLink}
          >
            <Text style={styles.backLinkText}>Back to alerts</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const unavailable = trip !== undefined && presentedTripStatus(trip) === 'unavailable';

  if (trip === undefined || (trip.status === 'safe' && !unavailable)) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="alert-detail-doodles" />
        <View style={styles.emptyScreen}>
          <EmptyState
            testID="alert-detail-unavailable"
            icon={
              trip?.status === 'safe'
                ? 'checkmark-circle-outline'
                : 'map-outline'
            }
            heading={
              trip?.status === 'safe'
                ? 'No alert for this trip'
                : 'Trip alert not found'
            }
            body={
              trip?.status === 'safe'
                ? 'Safe trips stay in My Trips and don’t have an alert detail page.'
                : 'This trip is no longer available.'
            }
            actionLabel="Back to alerts"
            onPress={() => router.back()}
            actionTestID="alert-detail-back-button"
          />
        </View>
      </SafeAreaView>
    );
  }

  if (unavailable) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper patternId="alert-detail-doodles" />
        <View style={styles.emptyScreen}>
          <EmptyState
            testID="alert-assessment-unavailable"
            icon="help-circle-outline"
            heading="Assessment unavailable"
            body="No processed advisory covers this trip’s dates or destinations. Missing data does not indicate safe conditions; check current official road and weather updates before travelling."
            actionLabel="Back to alerts"
            onPress={() => router.back()}
            actionTestID="alert-detail-back-button"
          />
        </View>
      </SafeAreaView>
    );
  }

  const destinations = alertDestinations(trip);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <TravelWallpaper patternId="alert-detail-doodles" />
      <FlatList
        testID="alert-detail-screen"
        data={destinations}
        keyExtractor={destinationKey}
        renderItem={renderDestination}
        ItemSeparatorComponent={destinationSeparator}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <AlertDetailHeader
            trip={trip}
            destinationCount={destinations.length}
            onBack={() => router.back()}
          />
        }
        ListFooterComponent={
          <AlertDetailFooter
            trip={trip}
            onRepair={() =>
              router.push({
                pathname: '/repair-plan',
                params: { tripId: trip.trip_id },
              })
            }
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  content: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space100,
    paddingBottom: theme.spacing.space400,
  },
  destinationGap: {
    height: theme.spacing.space150,
  },
  mutedText: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space150,
  },
  emptyScreen: {
    flex: 1,
    paddingHorizontal: theme.home.screenMargin,
    justifyContent: 'center',
  },
  backLink: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.space200,
  },
  backLinkText: {
    ...theme.typography.secondary,
    color: theme.colors.link,
    fontWeight: '600',
  },
});
