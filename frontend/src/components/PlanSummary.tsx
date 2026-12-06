// The top of the plan screen: the destination photo carrying
// the trip's headline, a cost strip under it stating the total
// and the per-day figure, then one details card holding the rest
// as labelled rows. The cost is the largest number on the screen
// because it is the answer users check first after a wizard.
//
// The hero photo is the first picked place's own photo, not a
// fixed one, so a Swat trip opens on Swat. It falls back to the
// Hunza photo when no place is picked.
import { Image, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { DESTINATIONS } from '../data/destinations';
import { formatDateRange, tripDays } from '../utils/date';
import { formatPkr, perDayPkr } from '../utils/budget';
import {
  interestLabel,
  repairPriorityLabel,
} from '../utils/trip-setup';
import type { TripSetupAnswers } from '../types/trip-setup';
import { DESTINATION_PHOTOS } from './destinationPhotos';
import PlanSummaryRow from './PlanSummaryRow';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

type PlanSummaryProps = {
  answers: TripSetupAnswers;
};

export default function PlanSummary({ answers }: PlanSummaryProps) {
  const destinations = answers.places
    .map((id) => DESTINATIONS.find((destination) => destination.id === id))
    .filter((destination) => destination !== undefined);
  const placeNames = destinations.map((destination) => destination.name);
  const interestNames = answers.interests.map(interestLabel);
  const perDay =
    answers.startDate !== null && answers.endDate !== null
      ? perDayPkr(answers.budgetPkr, answers.startDate, answers.endDate)
      : null;
  const days =
    answers.startDate !== null && answers.endDate !== null
      ? tripDays(answers.startDate, answers.endDate)
      : null;
  const heroPhoto =
    answers.places.length > 0
      ? DESTINATION_PHOTOS[answers.places[0]]
      : DESTINATION_PHOTOS.hunza;

  return (
    <View>
      <View style={styles.hero}>
        <Image
          source={heroPhoto}
          resizeMode="cover"
          style={styles.heroPhoto}
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
        <View style={styles.heroScrim} />
        <View style={styles.heroText}>
          <Text style={styles.heroKicker}>Your trip</Text>
          <Text testID="plan-heading" style={styles.heroTitle}>
            {placeNames.length > 0 ? placeNames.join(' and ') : 'Your trip'}
          </Text>
          {answers.city !== null ? (
            <Text testID="plan-summary-city" style={styles.heroMeta}>
              {`From ${answers.city}`}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.costStrip}>
        <GlassLayer />
        <View style={styles.costTopRow}>
          <Text style={styles.costLabel}>Total budget</Text>
          {days !== null ? (
            <Text style={styles.costLabel}>
              {days === 1 ? '1 day' : `${days} days`}
            </Text>
          ) : null}
        </View>
        <Text
          testID="plan-summary-budget"
          style={styles.costValue}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {`PKR ${formatPkr(answers.budgetPkr)}`}
        </Text>
        {perDay !== null ? (
          <Text style={styles.costSub}>
            {`About PKR ${formatPkr(perDay)} per day`}
          </Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <GlassLayer />
        {answers.startDate !== null && answers.endDate !== null ? (
          <PlanSummaryRow
            icon="calendar-outline"
            label="Dates"
            value={formatDateRange(answers.startDate, answers.endDate)}
            valueTestID="plan-summary-dates"
          />
        ) : null}
        {placeNames.length > 0 ? (
          <PlanSummaryRow
            icon="location-outline"
            label="Places"
            value={placeNames.join(', ')}
            valueTestID="plan-summary-places"
          />
        ) : null}
        {interestNames.length > 0 ? (
          <PlanSummaryRow
            icon="heart-outline"
            label="Interests"
            value={interestNames.join(', ')}
            valueTestID="plan-summary-interests"
          />
        ) : null}
        <PlanSummaryRow
          icon="people-outline"
          label="Group"
          value={
            answers.travelers === 1
              ? '1 traveler'
              : `${answers.travelers} travelers`
          }
          valueTestID="plan-summary-travelers"
        />
        {answers.priority !== null ? (
          <PlanSummaryRow
            icon="shield-checkmark-outline"
            label="If roads close"
            value={repairPriorityLabel(answers.priority)}
            valueTestID="plan-summary-priority"
            isLast
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    height: 220,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceSunken,
    justifyContent: 'flex-end',
  },
  heroPhoto: {
    ...StyleSheet.absoluteFill,
  },
  // The only place a wash is used: white text on a photo needs a
  // predictable value underneath it. The wash is on the photo, never
  // on a UI surface.
  heroScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.blanket,
    opacity: 0.42,
  },
  heroText: {
    padding: theme.spacing.space300,
  },
  heroKicker: {
    ...theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.textInverse,
    marginBottom: theme.spacing.space050,
  },
  heroTitle: {
    ...theme.typography.sectionTitle,
    color: theme.colors.textInverse,
  },
  heroMeta: {
    ...theme.typography.secondary,
    color: theme.colors.textInverse,
    marginTop: theme.spacing.space050,
  },
  // The cost strip: white, sitting between the photo and the
  // details card as the answer to "what will this cost me". It
  // stacks instead of sitting the days beside the total: at
  // 320px the two-column strip gave the big number about 110px
  // and even the default budget wrapped to two lines. Stacked,
  // the number gets the full width.
  costStrip: {
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    padding: theme.spacing.space300,
    marginTop: theme.spacing.space200,
    gap: theme.spacing.space050,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  costTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  costLabel: {
    ...theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.textSubtle,
  },
  costValue: {
    ...theme.typography.metricLarge,
    color: theme.colors.text,
  },
  costSub: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
  card: {
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    paddingHorizontal: theme.home.screenMargin,
    paddingVertical: theme.spacing.space050,
    marginTop: theme.spacing.space200,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
});
