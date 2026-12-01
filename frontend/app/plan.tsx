// The plan screen: the trip page from Flow 2. It answers one
// question before anything else, is my trip safe right now, then
// shows the trip day by day. Saved trips load by id from the local
// trip store; guarded answers params remain for stop details and
// legacy plan links.
//
// The top keeps the summary from the wizard landing (photo hero,
// cost strip, details card), then the safety banner, then the
// timeline or the route map, then the budget bar. The day-by-day
// plan is derived from the wizard answers by deriveItinerary:
// days split across the picked places, one mid-band hotel per
// stop, real drive times between stops. Tapping a stop opens its
// detail screen. Missing, deleted or corrupt trip data shows a
// designed state instead of crashing, so a stale link is safe.
//
// The stops are a FlatList with stable ids, per AGENTS.md. The
// header holds everything above the timeline; the footer holds
// the budget bar and the way home.
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../src/theme';
import { useTrips } from '../src/store/TripContext';
import { DESTINATIONS } from '../src/data/destinations';
import { todayLine, toIsoDate } from '../src/utils/date';
import { deriveItinerary } from '../src/utils/itinerary';
import { bannerSummary } from '../src/utils/safety';
import {
  parseTripSetupAnswers,
  tripSetupAnswersToParam,
} from '../src/utils/trip-setup';
import type { ItineraryStop } from '../src/types/itinerary';
import BudgetBar from '../src/components/BudgetBar';
import EmptyState from '../src/components/EmptyState';
import PlanSummary from '../src/components/PlanSummary';
import PrimaryButton from '../src/components/PrimaryButton';
import RouteMap from '../src/components/RouteMap';
import SafetyBanner from '../src/components/SafetyBanner';
import SectionHeading from '../src/components/SectionHeading';
import TimelineStopCard from '../src/components/TimelineStopCard';
import TravelWallpaper from '../src/components/TravelWallpaper';
import ViewToggle from '../src/components/ViewToggle';
import type { PlanView } from '../src/components/ViewToggle';

export default function Plan() {
  const params = useLocalSearchParams();
  const tripId = typeof params.tripId === 'string' ? params.tripId : null;
  const {
    status: tripsStatus,
    errorMessage: tripsError,
    isSignedIn,
    getTripById,
    retry,
  } = useTrips();
  const savedTrip = tripId === null ? undefined : getTripById(tripId);
  const hotelBand = savedTrip?.hotelBand ?? 'mid';
  const answers =
    tripId === null
      ? parseTripSetupAnswers(params.answers)
      : (savedTrip?.answers ?? null);
  const [view, setView] = useState<PlanView>('timeline');

  const now = useMemo(() => new Date(), []);
  const todayIso = toIsoDate(now);

  const plan = useMemo(
    () =>
      answers !== null
        ? deriveItinerary(answers, todayIso, hotelBand)
        : null,
    [answers, todayIso, hotelBand],
  );

  const openStop = useCallback(
    (stop: ItineraryStop) => {
      if (answers === null) {
        return;
      }
      router.push({
        pathname: '/stop-detail',
        params: {
          answers: tripSetupAnswersToParam(answers),
          stop: String(stop.index),
          hotelBand,
        },
      });
    },
    [answers, hotelBand],
  );

  const renderStop = useCallback(
    ({ item, index }: { item: ItineraryStop; index: number }) => (
      <TimelineStopCard stop={item} index={index} onPress={openStop} />
    ),
    [openStop],
  );

  if (tripId !== null && tripsStatus === 'loading') {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper />
        <View style={styles.loading}>
          <ActivityIndicator color={theme.colors.brand} />
          <Text style={styles.fallbackNote}>Loading your saved trip…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (tripId !== null && tripsStatus === 'error') {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper />
        <EmptyState
          icon="cloud-offline-outline"
          heading="Your trip couldn’t load"
          body={tripsError ?? 'Saved trips are temporarily unavailable.'}
          actionLabel="Try again"
          onPress={() => void retry()}
          actionTestID="plan-retry-trips-button"
        />
      </SafeAreaView>
    );
  }

  if (
    tripId !== null &&
    tripsStatus === 'ready' &&
    !isSignedIn
  ) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper />
        <EmptyState
          icon="person-outline"
          heading="Sign in to open this trip"
          body="Your saved trip is still on this device. Sign in with the account that created it."
          actionLabel="Sign in"
          onPress={() => router.replace('/login')}
          actionTestID="plan-sign-in-button"
        />
      </SafeAreaView>
    );
  }

  if (
    tripId !== null &&
    tripsStatus === 'ready' &&
    savedTrip === undefined
  ) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper />
        <EmptyState
          icon="map-outline"
          heading="Trip not found"
          body="It may have been removed from this device."
          actionLabel="Back to Home"
          onPress={() => router.replace('/home')}
          actionTestID="plan-missing-trip-home-button"
        />
      </SafeAreaView>
    );
  }

  if (answers === null) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper />
        <EmptyState
          icon="map-outline"
          heading="No trip planned yet"
          body="Plan a trip first, and your trip will show here."
          actionLabel="Plan a trip"
          onPress={() => router.replace('/trip-setup')}
          actionTestID="plan-empty-plan-button"
        />
      </SafeAreaView>
    );
  }

  // Dates are required by the wizard, but the route guard allows
  // them to be missing: without dates there is no timeline to
  // split, so the screen shows the summary and says so, instead
  // of a banner claiming the trip is clear.
  if (plan === null) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <TravelWallpaper />
        <View style={styles.fallback}>
          <PlanSummary answers={answers} />
          <Text style={styles.fallbackNote}>
            Pick dates to see your day-by-day plan.
          </Text>
          <PrimaryButton
            testID="plan-home-button"
            label="Back to Home"
            accessibilityLabel="Back to Home"
            onPress={() => router.replace('/home')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const summary = bannerSummary(plan.stops);
  const stops = plan.stops;
  const droppedNames = plan.droppedPlaces
    .map((id) => DESTINATIONS.find((item) => item.id === id)?.name ?? id)
    .filter((name) => name.length > 0);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <TravelWallpaper />
      <FlatList
        data={view === 'timeline' ? stops : []}
        keyExtractor={(stop) => stop.id}
        renderItem={renderStop}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.stopGap} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <PlanSummary answers={answers} />
            <View style={styles.bannerWrap}>
              <SafetyBanner summary={summary} testID="safety-banner" />
              <Text style={styles.freshness}>
                {`Mock advisories checked ${todayLine(now)}. Demo data, not real NDMA advisories.`}
              </Text>
            </View>
            <ViewToggle view={view} onChange={setView} />
            <View style={styles.sectionWrap}>
              <SectionHeading
                title={view === 'timeline' ? 'Day by day' : 'Your route'}
                testID="plan-section-heading"
              />
              {droppedNames.length > 0 ? (
                <View style={styles.droppedNote}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={theme.colors.information.icon}
                  />
                  <Text style={styles.droppedText}>
                    {`Your trip is short for ${plan.stops.length + droppedNames.length} places, so ${droppedNames.join(', ')} did not fit. Add more days to see them all.`}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          view === 'map' ? (
            <RouteMap origin={answers.city} stops={stops} testID="route-map" />
          ) : (
            <Text style={styles.noStops}>
              No places picked yet. Go back and pick where to go.
            </Text>
          )
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <BudgetBar
              totalLowPkr={plan.totalLowPkr}
              totalHighPkr={plan.totalHighPkr}
              budgetPkr={answers.budgetPkr}
              testID="budget-bar"
            />
            <PrimaryButton
              testID="plan-home-button"
              label="Back to Home"
              accessibilityLabel="Back to Home"
              onPress={() => router.replace('/home')}
            />
          </View>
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
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space150,
    padding: theme.home.screenMargin,
  },
  listContent: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space100,
    paddingBottom: theme.spacing.space400,
  },
  header: {
    gap: theme.spacing.space200,
  },
  bannerWrap: {
    gap: theme.spacing.space100,
  },
  // The freshness line: when the advisories were last checked.
  // The data is mock for now, and the line says so in plain
  // words, so a demo check is never mistaken for a real one.
  freshness: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  sectionWrap: {
    marginBottom: theme.spacing.space050,
  },
  droppedNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space100,
    backgroundColor: theme.colors.information.background,
    borderRadius: theme.radius.surface,
    padding: theme.spacing.space200,
    marginTop: theme.spacing.space100,
  },
  droppedText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    flex: 1,
    flexShrink: 1,
  },
  stopGap: {
    height: theme.spacing.space200,
  },
  noStops: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space200,
  },
  footer: {
    gap: theme.spacing.space200,
    marginTop: theme.spacing.space400,
  },
  fallback: {
    flex: 1,
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space100,
    paddingBottom: theme.spacing.space400,
    gap: theme.spacing.space200,
  },
  fallbackNote: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
});
