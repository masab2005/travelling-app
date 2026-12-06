import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { theme } from '../../src/theme';
import AlertTripCard from '../../src/components/AlertTripCard';
import EmptyState from '../../src/components/EmptyState';
import AlertsListHeader from '../../src/components/AlertsListHeader';
import BrandHeader from '../../src/components/BrandHeader';
import { presentedTripStatus } from '../../src/utils/advisory-presentation';
import type { DemoTrip } from '../../src/services/demo-trips';
import { useDemoTrips } from '../../src/hooks/useDemoTrips';

function cardSeparator() {
  return <View style={styles.cardGap} />;
}

export default function Alerts() {
  const { state: screenState, refreshing, refresh } = useDemoTrips();

  const tripsToReview = useMemo(
    () =>
      screenState.kind === 'ready'
        ? screenState.response.trips.filter((trip) => {
            const status = presentedTripStatus(trip);
            return status === 'alert' || status === 'caution';
          })
        : [],
    [screenState],
  );
  const alertCount = tripsToReview.filter(
    (trip) => presentedTripStatus(trip) === 'alert',
  ).length;
  const cautionCount = tripsToReview.filter(
    (trip) => presentedTripStatus(trip) === 'caution',
  ).length;
  const openAlert = useCallback((tripId: string) => {
    router.push({ pathname: '/alert-detail', params: { tripId } });
  }, []);
  const renderTrip = useCallback(
    ({ item }: { item: DemoTrip }) => (
      <AlertTripCard trip={item} onPress={openAlert} />
    ),
    [openAlert],
  );
  const tripKey = useCallback((trip: DemoTrip) => trip.trip_id, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BrandHeader />
      {screenState.kind === 'loading' ? (
        <View testID="alerts-loading" style={styles.state}>
          <ActivityIndicator color={theme.colors.brand} />
          <Text style={styles.stateText}>Checking travel updates…</Text>
        </View>
      ) : screenState.kind === 'error' ? (
        <View style={styles.errorState}>
          <View style={styles.errorHeader}>
            <Text style={styles.errorEyebrow}>Travel safety</Text>
            <Text style={styles.errorTitle} accessibilityRole="header">
              Alerts
            </Text>
          </View>
          <EmptyState
            testID="alerts-error"
            icon="cloud-offline-outline"
            heading="Couldn’t load trip alerts"
            body={screenState.message}
            actionLabel="Try again"
            onPress={() => void refresh()}
            actionTestID="alerts-retry"
          />
        </View>
      ) : (
        <FlatList
          testID="alerts-list"
          data={tripsToReview}
          keyExtractor={tripKey}
          renderItem={renderTrip}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={cardSeparator}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={theme.colors.brand}
            />
          }
          ListHeaderComponent={
            <AlertsListHeader
              tripCount={tripsToReview.length}
              alertCount={alertCount}
              cautionCount={cautionCount}
            />
          }
          ListEmptyComponent={
            <EmptyState
              testID="alerts-empty"
              icon="checkmark-circle-outline"
              heading="No trips to review"
              body="No Class 1 or Class 2 prediction with usable evidence is available in this sample. Missing model evidence does not mean conditions are safe; this is historical demo data, not a live check."
            />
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
    paddingTop: theme.spacing.space200,
    paddingBottom: theme.tabs.contentBottomPadding,
  },
  cardGap: {
    height: theme.spacing.space150,
  },
  errorHeader: {
    marginBottom: theme.spacing.space200,
  },
  errorEyebrow: {
    ...theme.typography.label,
    color: theme.colors.brand,
  },
  errorTitle: {
    ...theme.typography.display,
    color: theme.colors.text,
    marginTop: theme.spacing.space050,
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space150,
    padding: theme.home.screenMargin,
  },
  stateText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  errorState: {
    flex: 1,
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space200,
  },
});
