import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { DESTINATIONS } from '../data/destinations';
import type { HotelBand } from '../data/hotels';
import type { TripSetupAnswers } from '../types/trip-setup';
import { formatCostRange } from '../utils/itinerary';
import {
  formatDateRange,
  formatShortDate,
  toIsoDate,
  tripDays,
} from '../utils/date';
import { bannerSummary } from '../utils/safety';
import { buildTripPlanOptions } from '../utils/plan-options';
import type {
  RepairChange,
  RepairDateShift,
} from '../utils/repair-trip';
import EmptyState from './EmptyState';
import PrimaryButton from './PrimaryButton';
import ShadowCard from './ShadowCard';
import StatusLozenge from './StatusLozenge';
import TravelWallpaper from './TravelWallpaper';

type TripPlanOptionsProps = {
  answers: TripSetupAnswers;
  onBack: () => void;
  onApprove: (hotelBand: HotelBand) => Promise<void>;
  mode?: 'setup' | 'repair';
  repairChanges?: RepairChange[];
  repairDateShift?: RepairDateShift | null;
};

export default function TripPlanOptions({
  answers,
  onBack,
  onApprove,
  mode = 'setup',
  repairChanges = [],
  repairDateShift = null,
}: TripPlanOptionsProps) {
  const isRepair = mode === 'repair';
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const options = useMemo(
    () =>
      answers.startDate === null || answers.endDate === null
        ? []
        : buildTripPlanOptions(answers, todayIso),
    [answers, todayIso],
  );
  const [expandedBand, setExpandedBand] = useState<HotelBand | null>(null);
  const [selectedBand, setSelectedBand] = useState<HotelBand | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleApprove = async () => {
    if (selectedBand === null || saving) {
      return;
    }
    setSaving(true);
    setErrorMessage(null);
    try {
      await onApprove(selectedBand);
    } catch (error) {
      console.error('Failed to save the trip plan.', error);
      setSaving(false);
      setErrorMessage(
        isRepair
          ? 'We couldn’t update your trip. Please try again.'
          : 'We couldn’t save this plan. Please try again.',
      );
    }
  };

  if (answers.startDate === null || answers.endDate === null) {
    return (
      <SafeAreaView style={styles.container}>
        <TravelWallpaper />
        <EmptyState
          icon="calendar-outline"
          heading="Trip dates needed"
          body="Go back and choose your travel dates to review plan options."
          actionLabel="Back to setup"
          onPress={onBack}
          actionTestID="plan-options-back-empty"
        />
      </SafeAreaView>
    );
  }

  const duration = tripDays(answers.startDate, answers.endDate);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <TravelWallpaper />
      <View style={styles.topBar}>
        <Pressable
          testID="plan-options-back"
          accessibilityRole="button"
          accessibilityLabel={
            isRepair ? 'Back to trip alert' : 'Back to trip setup'
          }
          disabled={saving}
          onPress={onBack}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
      >
        <View style={styles.intro}>
          <Text
            accessibilityRole="header"
            testID="plan-options-title"
            style={styles.title}
          >
            {isRepair ? 'Choose your updated trip' : 'Choose your trip plan'}
          </Text>
          <Text style={styles.subtitle}>
            {isRepair
              ? repairDateShift === null
                ? 'We’ve suggested new stops for places affected by the travel notice. Choose the stay style and cost that suit you.'
                : 'The travel notice covers your current dates, so we suggest moving your trip. Choose the stay style and cost that suit you.'
              : 'The recommended choice follows your priority. Destinations and dates stay the same; stay style and estimated cost vary. Open an option to review the itinerary and suggestions.'}
          </Text>
        </View>

        {isRepair && repairDateShift !== null ? (
          <View testID="repair-date-change" style={styles.repairChanges}>
            <Text style={styles.detailHeading}>Suggested date change</Text>
            <Text style={styles.repairDestination}>
              {`Current dates: ${formatDateRange(repairDateShift.fromStartDate, repairDateShift.fromEndDate)}`}
            </Text>
            <Text style={styles.repairDestination}>
              {`Suggested dates: ${formatDateRange(repairDateShift.toStartDate, repairDateShift.toEndDate)}`}
            </Text>
            <Text style={styles.detailText}>
              {`These dates start after the travel notice ends on ${formatShortDate(repairDateShift.advisoryEndDate)}. The notice does not cover the suggested dates, and conditions can change, so check official updates before travelling.`}
            </Text>
          </View>
        ) : null}

        {isRepair && repairDateShift === null ? (
          <View testID="repair-route-changes" style={styles.repairChanges}>
            <Text style={styles.detailHeading}>Suggested route changes</Text>
            {repairChanges.map(({ from, to }) => (
              <View key={from} style={styles.repairChange}>
                <Text style={styles.repairDestination}>
                  {DESTINATIONS.find((destination) => destination.id === from)
                    ?.name ?? from}
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={theme.colors.brand}
                />
                <Text style={styles.repairDestination}>
                  {DESTINATIONS.find((destination) => destination.id === to)
                    ?.name ?? to}
                </Text>
              </View>
            ))}
            <Text style={styles.detailText}>
              These suggested stops had no matching warning in the saved
              travel notice for your dates. Conditions can change, so check
              official updates before you leave.
            </Text>
          </View>
        ) : null}

        <View style={styles.options}>
          {options.map((option, index) => {
            const expanded = expandedBand === option.band;
            const selected = selectedBand === option.band;
            const summary = bannerSummary(option.plan.stops);
            return (
              <ShadowCard
                key={option.band}
                padding={0}
                style={[
                  styles.optionCard,
                  selected ? styles.optionCardSelected : null,
                ]}
                testID={`plan-option-${option.band}`}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={`${option.title}, ${formatCostRange(option.plan.totalLowPkr, option.plan.totalHighPkr)} per person`}
                  testID={`plan-option-toggle-${option.band}`}
                  disabled={saving}
                  onPress={() =>
                    setExpandedBand(expanded ? null : option.band)
                  }
                  style={styles.optionHeader}
                >
                  <View style={styles.optionTitleRow}>
                    <View style={styles.optionTitle}>
                      <Text style={styles.optionCount}>
                        {`Option ${index + 1}`}
                      </Text>
                      <Text style={styles.optionName}>{option.title}</Text>
                    </View>
                    {option.recommended ? (
                      <View
                        testID="plan-option-recommended-badge"
                        style={styles.recommendedBadge}
                      >
                        <Ionicons
                          name="sparkles"
                          size={14}
                          color={theme.colors.information.textBolder}
                        />
                        <Text style={styles.recommendedText}>Recommended</Text>
                      </View>
                    ) : null}
                    {selected ? (
                      <View style={styles.selectedBadge}>
                        <Text style={styles.selectedText}>Selected</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
                  <View style={styles.optionSummaryRow}>
                    <Text style={styles.optionCost}>
                      {`${formatCostRange(option.plan.totalLowPkr, option.plan.totalHighPkr)} approx. per person`}
                    </Text>
                    <Ionicons
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={theme.colors.textSubtle}
                    />
                  </View>
                  <Text style={styles.optionRoute}>
                    {`${option.plan.stops.map((stop) => stop.name).join(' → ')} · ${duration} days`}
                  </Text>
                </Pressable>

                {expanded ? (
                  <View
                    testID={`plan-option-details-${option.band}`}
                    style={styles.details}
                  >
                    {isRepair ? null : (
                      <View style={styles.safetySummary}>
                        <Text style={styles.detailHeading}>Safety overview</Text>
                        <Text style={styles.safetyTitle}>{summary.title}</Text>
                        <Text style={styles.detailText}>{summary.body}</Text>
                      </View>
                    )}

                    <Text style={styles.detailHeading}>Your itinerary</Text>
                    {option.plan.stops.map((stop) => (
                      <View
                        key={stop.id}
                        testID={`plan-option-stop-${option.band}-${stop.destinationId}`}
                        style={styles.stop}
                      >
                        <View style={styles.stopTop}>
                          <View style={styles.stopNameWrap}>
                            <Text style={styles.stopName}>{stop.name}</Text>
                            <Text style={styles.stopDates}>
                              {`${stop.days} ${stop.days === 1 ? 'day' : 'days'} · ${stop.nights} ${stop.nights === 1 ? 'night' : 'nights'}`}
                            </Text>
                          </View>
                          {isRepair ? null : (
                            <StatusLozenge safety={stop.safety} />
                          )}
                        </View>
                        <View style={styles.hotelLine}>
                          <Ionicons
                            name="bed-outline"
                            size={18}
                            color={theme.colors.textSubtle}
                          />
                          <View style={styles.hotelTextWrap}>
                            <Text style={styles.hotelName}>{stop.hotel.name}</Text>
                            {stop.nights > 0 ? (
                              <Text style={styles.hotelPrice}>
                                {`${formatCostRange(stop.hotel.priceLowPkr, stop.hotel.priceHighPkr)} approx. per night`}
                              </Text>
                            ) : null}
                            {stop.hotel.confidence === 'low' ? (
                              <Text style={styles.hotelPrice}>
                                Price information has low confidence.
                              </Text>
                            ) : null}
                          </View>
                        </View>
                        <Text style={styles.driveLine}>
                          {stop.driveHours === null || stop.driveKm === null
                            ? 'Drive time not listed'
                            : `${stop.driveHours} hr drive · ${stop.driveKm} km from ${stop.driveFrom ?? 'previous stop'}`}
                        </Text>
                        {!isRepair && stop.advisoryText !== null ? (
                          <Text style={styles.advisory}>{stop.advisoryText}</Text>
                        ) : null}
                        {stop.activities.length > 0 ? (
                          <View style={styles.activities}>
                            <Text style={styles.activitiesHeading}>
                              Suggested experiences
                            </Text>
                            {stop.activities.map((activity) => (
                              <View key={activity.id} style={styles.activity}>
                                <Ionicons
                                  name="leaf-outline"
                                  size={16}
                                  color={theme.colors.success.icon}
                                />
                                <Text style={styles.activityText}>
                                  {activity.visitHours.length > 0
                                  ? `${activity.name} · ${activity.visitHours}${activity.visitHours.includes('day') ? '' : ' hr'}`
                                    : activity.name}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : null}
                      </View>
                    ))}
                    <Text style={styles.costDisclaimer}>
                      Hotel and trip costs are approximate ranges from the
                      bundled dataset. Rates vary by date and availability;
                      activity entry fees are not included.
                    </Text>
                    <PrimaryButton
                      testID={`plan-option-select-${option.band}`}
                      label={selected ? 'Option selected' : 'Select this option'}
                      icon={selected ? 'checkmark-circle-outline' : undefined}
                      disabled={saving}
                      onPress={() => {
                        setSelectedBand(option.band);
                        setErrorMessage(null);
                      }}
                    />
                  </View>
                ) : null}
              </ShadowCard>
            );
          })}
        </View>
        {errorMessage !== null ? (
          <Text
            accessibilityRole="alert"
            testID="plan-options-save-error"
            style={styles.error}
          >
            {errorMessage}
          </Text>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        {saving ? (
          <View style={styles.saving}>
            <ActivityIndicator color={theme.colors.brand} />
            <Text style={styles.savingText}>
              {isRepair ? 'Saving your updated trip…' : 'Saving your plan…'}
            </Text>
          </View>
        ) : null}
        <PrimaryButton
          testID="plan-options-approve"
          label={isRepair ? 'Save updated trip' : 'Approve and save plan'}
          icon="checkmark"
          disabled={selectedBand === null || saving}
          onPress={() => void handleApprove()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  topBar: {
    paddingHorizontal: theme.home.screenMargin,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space100,
    paddingBottom: theme.spacing.space300,
    gap: theme.spacing.space300,
  },
  intro: {
    gap: theme.spacing.space100,
  },
  title: {
    ...theme.typography.question,
    color: theme.colors.text,
  },
  subtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  options: {
    gap: theme.spacing.space150,
  },
  optionCard: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionCardSelected: {
    borderColor: theme.colors.borderSelected,
  },
  optionHeader: {
    padding: theme.spacing.space200,
    gap: theme.spacing.space100,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.space100,
  },
  optionTitle: {
    flex: 1,
    gap: theme.spacing.space050,
  },
  optionCount: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  optionName: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  recommendedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space050,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.information.background,
    paddingHorizontal: theme.spacing.space100,
    paddingVertical: theme.spacing.space050,
  },
  recommendedText: {
    ...theme.typography.caption,
    color: theme.colors.information.textBolder,
    fontWeight: '600',
  },
  selectedBadge: {
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.brandSoft,
    paddingHorizontal: theme.spacing.space100,
    paddingVertical: theme.spacing.space050,
  },
  selectedText: {
    ...theme.typography.caption,
    color: theme.colors.brand,
    fontWeight: '600',
  },
  optionSubtitle: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
  optionSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.space100,
  },
  optionCost: {
    ...theme.typography.label,
    color: theme.colors.text,
    flex: 1,
  },
  optionRoute: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    padding: theme.spacing.space200,
    gap: theme.spacing.space150,
  },
  safetySummary: {
    backgroundColor: theme.colors.muted,
    borderRadius: theme.radius.control,
    padding: theme.spacing.space150,
    gap: theme.spacing.space050,
  },
  repairChanges: {
    backgroundColor: theme.colors.information.background,
    borderRadius: theme.radius.control,
    padding: theme.spacing.space150,
    gap: theme.spacing.space100,
  },
  repairChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space100,
  },
  repairDestination: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
    flexShrink: 1,
  },
  detailHeading: {
    ...theme.typography.label,
    color: theme.colors.text,
  },
  safetyTitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
  },
  detailText: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
  stop: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    paddingTop: theme.spacing.space150,
    gap: theme.spacing.space100,
  },
  stopTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing.space100,
  },
  stopNameWrap: {
    flex: 1,
    gap: theme.spacing.space050,
  },
  stopName: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  stopDates: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  hotelLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space100,
  },
  hotelTextWrap: {
    flex: 1,
    gap: theme.spacing.space050,
  },
  hotelName: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
  },
  hotelPrice: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  driveLine: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  advisory: {
    ...theme.typography.secondary,
    color: theme.colors.warning.textBolder,
  },
  activities: {
    gap: theme.spacing.space050,
    marginTop: theme.spacing.space050,
  },
  activitiesHeading: {
    ...theme.typography.label,
    color: theme.colors.text,
  },
  activity: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space100,
  },
  activityText: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    flex: 1,
  },
  costDisclaimer: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  error: {
    ...theme.typography.bodySmall,
    color: theme.colors.danger.textBolder,
  },
  footer: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space150,
    paddingBottom: theme.spacing.space200,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairline,
    backgroundColor: theme.colors.canvas,
    gap: theme.spacing.space100,
  },
  saving: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space100,
  },
  savingText: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
});
