import { useEffect } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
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
import { todayLine } from '../utils/date';
import { firstNameOf } from '../utils/user';
import NextTripCard from './NextTripCard';
import PrimaryButton from './PrimaryButton';
import SectionHeading from './SectionHeading';
import TravelWallpaper from './TravelWallpaper';

// Home focuses on the main planning action and one current trip. The
// complete trip list belongs in the My trips tab.
type HomeScreenProps = {
  trips?: SavedTrip[];
  tripsLoading?: boolean;
  tripError?: string | null;
  onRetryTrips?: () => void;
  onOpenTrip?: (tripId: string) => void;
  onPlanTrip: () => void;
};

export default function HomeScreen({
  trips = [],
  tripsLoading = false,
  tripError = null,
  onRetryTrips,
  onOpenTrip,
  onPlanTrip,
}: HomeScreenProps) {
  const { accounts, currentUser } = useAuth();
  const reduceMotion = useReducedMotion();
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
        <TravelWallpaper />
        <View style={styles.centered}>
          <Text style={styles.heading}>Hi there</Text>
          <Text style={styles.body}>
            The login list could not be loaded. Close the app and try
            again.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const greeting = `Hi ${firstNameOf(currentUser?.name ?? '')}`;
  const currentTrip = trips[0];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <TravelWallpaper />
      <Animated.View testID="home-fade" style={[styles.fade, fadeStyle]}>
        <ScrollView
          testID="home-content"
          contentContainerStyle={styles.content}
        >
          <View style={styles.greetingBlock}>
            <Text testID="today-date" style={styles.date}>
              {todayLine(new Date())}
            </Text>
            <Text testID="greeting" style={styles.heading}>
              {greeting}
            </Text>
            <Text style={styles.greetingSubtext}>
              Ready for your next adventure?
            </Text>
          </View>

          <View testID="plan-trip-feature" style={styles.planFeature}>
            <View style={styles.featureIcon} accessibilityElementsHidden>
              <Ionicons
                name="map-outline"
                size={24}
                color={theme.colors.textInverse}
              />
            </View>
            <Text style={styles.featureTitle}>Plan a safer trip</Text>
            <Text style={styles.featureBody}>
              Choose your destinations, dates, interests, and budget to build
              a trip that feels like yours.
            </Text>
            <PrimaryButton
              testID="home-plan-trip-button"
              label="Plan a trip"
              icon="arrow-forward"
              onPress={onPlanTrip}
            />
          </View>

          <View style={styles.currentTripBlock}>
            <SectionHeading
              title="Current trip"
              testID="current-trip-heading"
            />
            {tripsLoading ? (
              <View testID="current-trip-loading" style={styles.tripMessage}>
                <ActivityIndicator color={theme.colors.brand} />
                <Text style={styles.body}>Loading your trips…</Text>
              </View>
            ) : tripError !== null ? (
              <View testID="current-trip-error" style={styles.tripMessage}>
                <Text style={styles.body}>{tripError}</Text>
                {onRetryTrips !== undefined ? (
                  <PrimaryButton label="Try again" onPress={onRetryTrips} />
                ) : null}
              </View>
            ) : (
              <NextTripCard
                trip={currentTrip}
                onPress={
                  currentTrip === undefined || onOpenTrip === undefined
                    ? undefined
                    : () => onOpenTrip(currentTrip.id)
                }
              />
            )}
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  fade: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: theme.spacing.space300,
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space200,
    paddingBottom: theme.tabs.contentBottomPadding,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.home.screenMargin,
  },
  greetingBlock: {
    gap: theme.spacing.space050,
  },
  date: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
  },
  heading: {
    ...theme.typography.display,
    color: theme.colors.text,
  },
  greetingSubtext: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  planFeature: {
    backgroundColor: theme.colors.brandSoft,
    borderRadius: theme.radius.surface,
    padding: theme.spacing.space300,
    gap: theme.spacing.space150,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    ...theme.typography.sectionTitle,
    color: theme.colors.text,
  },
  featureBody: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  currentTripBlock: {
    paddingBottom: theme.spacing.space100,
  },
  tripMessage: {
    minHeight: theme.home.nextTripCardHeight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space150,
    padding: theme.spacing.space300,
    borderRadius: theme.radius.surface,
    backgroundColor: theme.colors.surface,
  },
  body: {
    ...theme.typography.body,
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: theme.spacing.space100,
  },
});
