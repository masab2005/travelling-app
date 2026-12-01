import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { theme } from '../../src/theme';
import TravelWallpaper from '../../src/components/TravelWallpaper';
import SectionHeading from '../../src/components/SectionHeading';
import TripCard from '../../src/components/TripCard';
import EmptyState from '../../src/components/EmptyState';
import { useTrips } from '../../src/store/TripContext';
import { toSavedTripCard } from '../../src/utils/saved-trip';

export default function MyTrips() {
  const { status, errorMessage, trips, retry } = useTrips();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <TravelWallpaper />
      {status === 'loading' ? (
        <View testID="my-trips-loading" style={styles.message}>
          <ActivityIndicator color={theme.colors.brand} />
          <Text style={styles.note}>Loading your saved trips…</Text>
        </View>
      ) : status === 'error' ? (
        <EmptyState
          icon="cloud-offline-outline"
          heading="Your trips couldn’t load"
          body={errorMessage ?? 'Saved trips are temporarily unavailable.'}
          actionLabel="Try again"
          onPress={() => void retry()}
          actionTestID="my-trips-retry"
        />
      ) : trips.length === 0 ? (
        <EmptyState
          icon="map-outline"
          heading="No trips saved yet"
          body="Plan your first trip and it will appear here."
          actionLabel="Plan a trip"
          onPress={() => router.push('/trip-setup')}
          actionTestID="my-trips-plan-button"
        />
      ) : (
        <FlatList
          testID="my-trips-list"
          data={trips}
          keyExtractor={(trip) => trip.id}
          renderItem={({ item }) => (
            <TripCard
              trip={toSavedTripCard(item)}
              onPress={() =>
                router.push({ pathname: '/plan', params: { tripId: item.id } })
              }
            />
          )}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.header}>
              <SectionHeading title="My trips" />
              <Text style={styles.note}>
                Your saved plans are stored on this device.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  listContent: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space150,
    paddingBottom: theme.tabs.contentBottomPadding,
  },
  header: {
    marginBottom: theme.spacing.space150,
  },
  note: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  message: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space150,
    padding: theme.home.screenMargin,
  },
});
