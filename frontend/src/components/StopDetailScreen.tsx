// Stop detail (flows doc screen 4): what a stop is, what to do
// there, where to stay, what it costs, and why it is safe or
// not. The stop is picked by index from the derived itinerary,
// so this screen never computes costs or safety on its own.
//
// Entry fees are shown per activity and never added to the
// totals: a blank fee means "not listed", never "free". The
// safety reason names the advisory when there is one, and the
// source line says the data is mock, so a demo check is never
// mistaken for a real NDMA advisory.
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { formatDateRange, toIsoDate } from '../utils/date';
import { formatPkr } from '../utils/budget';
import { deriveItinerary } from '../utils/itinerary';
import type { HotelBand } from '../data/hotels';
import type { TripSetupAnswers } from '../types/trip-setup';
import type { StopSafety } from '../types/itinerary';
import EmptyState from './EmptyState';
import PlanBTag from './PlanBTag';
import PlanSummaryRow from './PlanSummaryRow';
import PrimaryButton from './PrimaryButton';
import SectionHeading from './SectionHeading';
import ShadowCard from './ShadowCard';
import StatusLozenge from './StatusLozenge';
import StopActivities from './StopActivities';
import StopCostBreakdown from './StopCostBreakdown';
import StopStay from './StopStay';

const SAFETY_REASON: Record<
  StopSafety,
  { reason: string; source: string | null }
> = {
  safe: {
    reason: 'No advisories cover these dates.',
    source: 'Checked against demo advisories.',
  },
  watch: {
    reason: '',
    source: 'Source: Demo advisory (mock data)',
  },
  alert: {
    reason: '',
    source: 'Source: Demo advisory (mock data)',
  },
  nodata: {
    reason: 'No advisory data yet for these dates.',
    source: 'Your dates are beyond the advisory window. Check again closer to your trip.',
  },
};

type StopDetailScreenProps = {
  answers: TripSetupAnswers;
  hotelBand?: HotelBand;
  stopIndex: number;
  onBack: () => void;
};

export default function StopDetailScreen({
  answers,
  hotelBand = 'mid',
  stopIndex,
  onBack,
}: StopDetailScreenProps) {
  const now = useMemo(() => new Date(), []);
  const plan = useMemo(
    () => deriveItinerary(answers, toIsoDate(now), hotelBand),
    [answers, hotelBand, now],
  );
  const stop =
    plan !== null ? plan.stops.find((item) => item.index === stopIndex) : undefined;

  if (stop === undefined) {
    return (
      <View style={styles.emptyWrap}>
        <EmptyState
          icon="map-outline"
          heading="Stop not found"
          body="That stop is not on this trip. Go back to the plan and pick a stop from there."
          actionLabel="Back to plan"
          onPress={onBack}
          actionTestID="stop-detail-empty-back-button"
        />
      </View>
    );
  }

  const safety = SAFETY_REASON[stop.safety];
  const safetyReason =
    stop.safety === 'watch' || stop.safety === 'alert'
      ? (stop.advisoryText ?? 'An advisory covers this stop.')
      : safety.reason;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <View style={styles.topBlock}>
        <View style={styles.topRow}>
          <Pressable
            testID="stop-detail-back-button"
            accessibilityRole="button"
            accessibilityLabel="Back to plan"
            onPress={onBack}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </Pressable>
          <Text style={styles.stepLabel}>
            {`Stop ${stop.index + 1} of ${plan?.stops.length ?? 1}`}
          </Text>
        </View>
        <Text testID="stop-detail-heading" style={styles.title}>
          {stop.name}
        </Text>
        <Text style={styles.dates}>
          {`${formatDateRange(stop.startDate, stop.endDate)} · ${stop.days} ${stop.days === 1 ? 'day' : 'days'}`}
        </Text>
        <View style={styles.statusRow}>
          <StatusLozenge
            safety={stop.safety}
            testID="stop-detail-safety"
          />
          <PlanBTag testID="stop-detail-planb" />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeading title="Safety" testID="stop-detail-safety-heading" />
        <ShadowCard>
          <Text style={styles.reason}>{safetyReason}</Text>
          {safety.source !== null ? (
            <Text style={styles.source}>{safety.source}</Text>
          ) : null}
        </ShadowCard>
      </View>

      <View style={styles.section}>
        <StopActivities activities={stop.activities} />
      </View>

      <View style={styles.section}>
        <StopStay hotel={stop.hotel} />
      </View>

      <View style={styles.section}>
        <StopCostBreakdown stop={stop} />
      </View>

      <View style={styles.section}>
        <SectionHeading title="Getting there" testID="stop-detail-drive-heading" />
        <ShadowCard padding={theme.spacing.space050}>
          <PlanSummaryRow
            icon="navigate-outline"
            label="From"
            value={stop.driveFrom ?? 'Not set'}
          />
          <PlanSummaryRow
            icon="car-outline"
            label="Drive"
            value={
              stop.driveHours !== null && stop.driveKm !== null
                ? `${stop.driveHours} hr · ${formatPkr(stop.driveKm)} km`
                : 'Drive time not listed'
            }
            isLast
          />
        </ShadowCard>
      </View>

      <PrimaryButton
        testID="stop-detail-back-to-plan-button"
        label="Back to plan"
        accessibilityLabel="Back to plan"
        onPress={onBack}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space100,
    paddingBottom: theme.spacing.space400,
  },
  emptyWrap: {
    flex: 1,
  },
  topBlock: {
    gap: theme.spacing.space150,
    marginBottom: theme.spacing.space300,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space150,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  title: {
    ...theme.typography.display,
    color: theme.colors.text,
  },
  dates: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space100,
  },
  // A section is a heading and its card, with the heading's own
  // margin keeping it close to its content and the section
  // margin keeping it far from the next section.
  section: {
    marginBottom: theme.spacing.space300,
  },
  reason: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  source: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space100,
  },
  note: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space100,
  },
});
