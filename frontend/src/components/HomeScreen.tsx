import { useEffect } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAuth } from '../store/AuthContext';
import { theme } from '../theme';
import type { SavedTrip } from '../types/trip';
import type { DemoTrip } from '../services/demo-trips';
import { todayLine } from '../utils/date';
import { firstNameOf } from '../utils/user';
import { presentedTripStatus } from '../utils/advisory-presentation';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';
import NextTripCard from './NextTripCard';
import AlertTripCard from './AlertTripCard';
import PrimaryButton from './PrimaryButton';
import LiquidButton from './LiquidButton';
import SectionHeading from './SectionHeading';
import BrandHeader from './BrandHeader';

type HomeScreenProps = {
  trips?: SavedTrip[];
  tripsLoading?: boolean;
  tripError?: string | null;
  onRetryTrips?: () => void;
  onOpenTrip?: (tripId: string) => void;
  onPlanTrip: () => void;
  onViewTrips?: () => void;
  onViewAlerts?: () => void;
  demoTrips?: DemoTrip[];
  demoTripsLoading?: boolean;
  demoTripsError?: string | null;
  onRetryDemoTrips?: () => void;
  onOpenAlert?: (tripId: string) => void;
};

export default function HomeScreen({
  trips = [],
  tripsLoading = false,
  tripError = null,
  onRetryTrips,
  onOpenTrip,
  onPlanTrip,
  onViewTrips,
  onViewAlerts,
  demoTrips = [],
  demoTripsLoading = false,
  demoTripsError = null,
  onRetryDemoTrips,
  onOpenAlert,
}: HomeScreenProps) {
  const { accounts, currentUser } = useAuth();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const wideLayout = width >= 820;
  const fade = useSharedValue(0);

  useEffect(() => {
    fade.value = withTiming(1, {
      duration: reduceMotion ? 0 : theme.motion.duration.xlong,
    });
  }, [fade, reduceMotion]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  if (!accounts.ok) {
    return (
      <SafeAreaView style={styles.container}>
        <BrandHeader />
        <View style={styles.centered}>
          <Text style={styles.heading}>Hi there</Text>
          <Text style={styles.body}>
            The login list could not be loaded. Close the app and try again.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const firstName = currentUser ? firstNameOf(currentUser.name) : '';
  const greeting = firstName.length > 0
    ? `Assalam-o-Alaikum, ${firstName}`
    : 'Assalam-o-Alaikum';
  const currentTrip = trips[0];
  const tripsToReview = demoTrips
    .filter((trip) => {
      const status = presentedTripStatus(trip);
      return status === 'alert' || status === 'caution';
    })
    .slice(0, 2);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BrandHeader />
      <Animated.View testID="home-fade" style={[styles.fade, fadeStyle]}>
        <ScrollView testID="home-content" contentContainerStyle={styles.content}>
          <View style={styles.welcome}>
            <Text testID="today-date" style={styles.eyebrow}>
              {todayLine(new Date())}
            </Text>
            <Text style={styles.workspace}>Northern Pakistan · Demo Workspace</Text>
            <Text testID="greeting" style={styles.heading}>{greeting}</Text>
            <Text style={styles.introCopy}>
              Plan northern routes with bundled destination data and review historical travel notices before you set off.
            </Text>
            <PrimaryButton
              testID="home-plan-trip-button"
              label="Plan a trip"
              routeIcon
              iconTestID="home-plan-trip-route-icon"
              onPress={onPlanTrip}
              style={[styles.planButton, wideLayout ? styles.planButtonWide : null]}
            />
          </View>

          <View style={[styles.columns, wideLayout ? styles.columnsWide : null]}>
            <View style={[styles.tripColumn, wideLayout ? styles.tripColumnWide : null]}>
              <SectionHeading
                title="Next planned trip"
                testID="current-trip-heading"
                action={onViewTrips ? { label: 'All trips', onPress: onViewTrips } : undefined}
              />
              {tripsLoading ? (
                <View testID="current-trip-loading" style={styles.tripMessage}>
                  <GlassLayer />
                  <ActivityIndicator color={theme.colors.brand} />
                  <Text style={styles.body}>Loading your trips…</Text>
                </View>
              ) : tripError !== null ? (
                <View testID="current-trip-error" style={styles.tripMessage}>
                  <GlassLayer />
                  <Text style={styles.body}>{tripError}</Text>
                  {onRetryTrips ? <PrimaryButton label="Try again" onPress={onRetryTrips} /> : null}
                </View>
              ) : (
                <NextTripCard
                  trip={currentTrip}
                  onPress={currentTrip && onOpenTrip ? () => onOpenTrip(currentTrip.id) : undefined}
                />
              )}
            </View>

            <View style={[styles.updatesColumn, wideLayout ? styles.updatesColumnWide : null]}>
              <View style={styles.updatesHeader}>
                <Text style={styles.sectionTitle}>Travel updates</Text>
                {onViewAlerts ? (
                  <LiquidButton
                    testID="home-review-alerts"
                    label="Review alerts"
                    accessibilityLabel="Review demo alerts"
                    onPress={onViewAlerts}
                    icon="arrow-forward"
                    iconPosition="trailing"
                    size="sm"
                    backgroundColor="transparent"
                    borderColor="transparent"
                    textColor={theme.colors.brand}
                    activeTextColor={theme.colors.brand}
                    fillColor={theme.colors.backgroundSelected}
                    labelFontSize={12}
                    labelLineHeight={16}
                    style={styles.reviewAlerts}
                  />
                ) : null}
              </View>

              <View testID="home-demo-disclosure" style={styles.historyNotice}>
                <Ionicons name="time-outline" size={20} color={theme.colors.information.icon} />
                <View style={styles.historyCopy}>
                  <Text style={styles.historyTitle}>Historical demo analysis — NOT LIVE</Text>
                  <Text style={styles.historyBody}>
                    Sample PDF analysis only. Not a live NDMA or PMD feed.
                  </Text>
                </View>
              </View>

              {demoTripsLoading ? (
                <View testID="home-alerts-loading" style={styles.noticeState}>
                  <GlassLayer />
                  <ActivityIndicator color={theme.colors.brand} />
                  <Text style={styles.body}>Loading historical sample notices…</Text>
                </View>
              ) : demoTripsError ? (
                <View testID="home-alerts-error" style={styles.noticeState}>
                  <GlassLayer />
                  <Text style={styles.body}>{demoTripsError}</Text>
                  {onRetryDemoTrips ? <PrimaryButton label="Try again" onPress={onRetryDemoTrips} /> : null}
                </View>
              ) : tripsToReview.length > 0 ? (
                <View style={styles.noticeList}>
                  {tripsToReview.map((trip) => (
                    <AlertTripCard
                      key={trip.trip_id}
                      trip={trip}
                      onPress={(tripId) => onOpenAlert?.(tripId)}
                    />
                  ))}
                </View>
              ) : (
                <View testID="home-alerts-empty" style={styles.noticeState}>
                  <GlassLayer />
                  <Text style={styles.body}>
                    No Class 1 or Class 2 model results are available in this historical sample. Missing evidence does not mean conditions are safe; this is not live.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.canvas },
  fade: { flex: 1 },
  content: {
    flexGrow: 1,
    gap: theme.spacing.space300,
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space200,
    paddingBottom: theme.tabs.contentBottomPadding,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.home.screenMargin },
  welcome: { gap: theme.spacing.space050 },
  eyebrow: { ...theme.typography.caption, color: theme.colors.textSubtle },
  workspace: { ...theme.typography.label, color: theme.colors.textSubtle, marginTop: theme.spacing.space050 },
  heading: { ...theme.typography.question, color: theme.colors.text },
  introCopy: { ...theme.typography.bodySmall, color: theme.colors.textSubtle, maxWidth: 680, marginTop: theme.spacing.space050 },
  planButton: { alignSelf: 'stretch', marginTop: theme.spacing.space100 },
  planButtonWide: { alignSelf: 'flex-start', minWidth: 230 },
  columns: { gap: theme.spacing.space300 },
  columnsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.space200 },
  tripColumn: { gap: theme.spacing.space100 },
  tripColumnWide: { flex: 7 },
  updatesColumn: { gap: theme.spacing.space100 },
  updatesColumnWide: { flex: 5 },
  updatesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.space100, minHeight: 44 },
  sectionTitle: { ...theme.typography.heading, color: theme.colors.text, flexShrink: 1 },
  reviewAlerts: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 4 },
  historyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space100,
    paddingHorizontal: theme.spacing.space150,
    paddingVertical: theme.spacing.space100,
    borderRadius: theme.radius.control,
    backgroundColor: theme.colors.information.background,
    borderWidth: 1,
    borderColor: theme.colors.information.border,
  },
  historyCopy: { flex: 1, gap: 1 },
  historyTitle: { ...theme.typography.caption, fontFamily: 'Poppins-Medium', color: theme.colors.text },
  historyBody: { ...theme.typography.caption, color: theme.colors.textSubtle },
  noticeList: { gap: theme.spacing.space100 },
  noticeState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space100,
    minHeight: 90,
    padding: theme.spacing.space200,
    borderRadius: theme.radius.control,
    borderWidth: 1,
    borderColor: GLASS_RIM,
    backgroundColor: GLASS_SURFACE,
    overflow: 'hidden',
  },
  tripMessage: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space150,
    padding: theme.spacing.space300,
    borderRadius: theme.radius.control,
    borderWidth: 1,
    borderColor: GLASS_RIM,
    backgroundColor: GLASS_SURFACE,
    overflow: 'hidden',
  },
  body: { ...theme.typography.bodySmall, color: theme.colors.text, textAlign: 'center' },
});
