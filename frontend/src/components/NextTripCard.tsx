import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { SavedTrip } from '../types/trip';
import StatusLozenge from './StatusLozenge';
import { TRIP_PHOTOS } from './tripPhotos';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

type NextTripCardProps = {
  trip?: SavedTrip;
  onPress?: () => void;
};

export default function NextTripCard({ trip, onPress }: NextTripCardProps) {
  if (trip === undefined) {
    return (
      <View testID="current-trip-card" style={[styles.card, styles.emptyCard]}>
        <GlassLayer />
        <View style={styles.emptyHeader}>
          <View
            testID="empty-trip-route-icon"
            style={styles.emptyIcon}
            accessibilityElementsHidden
          >
            <FontAwesome5 name="route" solid size={21} color={theme.colors.brand} />
          </View>
          <View style={styles.emptyTag}>
            <Text style={styles.emptyTagText}>TRIP PLANNER</Text>
          </View>
        </View>
        <Text style={styles.emptyTitle}>No current trip yet</Text>
        <Text style={styles.emptyMeta}>
          Plan one and SafeSafar checks the roads before you go.
        </Text>
        <View style={styles.emptySteps}>
          <View style={styles.emptyStep}>
            <View style={[styles.stepDot, styles.stepDotActive]} />
            <Text style={styles.stepLabel}>DESTINATION</Text>
          </View>
          <View style={styles.stepLine} />
          <View style={styles.emptyStep}>
            <View style={styles.stepDot} />
            <Text style={styles.stepLabel}>TRAVEL DATES</Text>
          </View>
          <View style={styles.stepLine} />
          <View style={styles.emptyStep}>
            <View style={styles.stepDot} />
            <Text style={styles.stepLabel}>ROAD CHECK</Text>
          </View>
        </View>
      </View>
    );
  }

  const content = (
    <>
      <Image
        testID={`trip-photo-${trip.id}`}
        source={TRIP_PHOTOS[trip.photo]}
        resizeMode="cover"
        style={styles.photo}
        importantForAccessibility="no"
        accessibilityElementsHidden
      />
      <View style={styles.cardBody}>
        <View style={styles.tripHeader}>
          <View style={styles.tripCopy}>
            <Text style={styles.title} numberOfLines={2}>{trip.places}</Text>
            <Text style={styles.meta}>{`${trip.dates} · ${trip.days} days`}</Text>
          </View>
          <StatusLozenge
            safety={trip.safety}
            testID={`trip-safety-${trip.id}`}
          />
        </View>
        <Text style={styles.description}>
          Your saved route is ready to review. Check your itinerary and the latest available advisory information before departure.
        </Text>
        <View style={styles.footer}>
          <View style={styles.duration}>
            <Text style={styles.durationLabel}>Trip length</Text>
            <Text style={styles.durationValue}>{trip.days} days</Text>
          </View>
          <View style={styles.viewItinerary}>
            <Text style={styles.viewItineraryText}>View itinerary</Text>
            <Ionicons name="arrow-forward" size={16} color={theme.colors.brand} />
          </View>
        </View>
      </View>
    </>
  );

  if (onPress === undefined) {
    return (
      <View testID="current-trip-card" style={styles.card}>
        <GlassLayer />
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID="current-trip-card"
      accessibilityRole="button"
      accessibilityLabel={`Current trip: ${trip.places}, ${trip.dates}. View itinerary.`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
    >
      <GlassLayer />
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.control,
    overflow: 'hidden',
    backgroundColor: GLASS_SURFACE,
    borderWidth: 1,
    borderColor: GLASS_RIM,
    shadowColor: '#292724',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardPressed: { transform: [{ scale: theme.motion.pressScale }] },
  photo: { width: '100%', height: 192 },
  cardBody: { padding: theme.spacing.space200, gap: theme.spacing.space150 },
  tripHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.spacing.space150 },
  tripCopy: { flex: 1, gap: theme.spacing.space050 },
  title: { ...theme.typography.heading, color: theme.colors.text },
  meta: { ...theme.typography.secondary, color: theme.colors.textSubtle, fontVariant: ['tabular-nums'] },
  description: { ...theme.typography.secondary, color: theme.colors.textSubtle },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.hairline,
    paddingTop: theme.spacing.space150,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.space150,
  },
  duration: { gap: 2 },
  durationLabel: { ...theme.typography.caption, color: theme.colors.textSubtle },
  durationValue: { ...theme.typography.label, color: theme.colors.text },
  viewItinerary: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  viewItineraryText: { ...theme.typography.label, color: theme.colors.brand },
  emptyCard: {
    minHeight: 220,
    padding: 20,
    justifyContent: 'center',
    gap: theme.spacing.space100,
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  emptyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.space050,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTag: {
    minHeight: 28,
    paddingHorizontal: theme.spacing.space150,
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  emptyTagText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 9,
    lineHeight: 13,
    letterSpacing: 0.8,
    color: theme.colors.textSubtle,
  },
  emptyTitle: { ...theme.typography.heading, color: theme.colors.text },
  emptyMeta: { ...theme.typography.bodySmall, color: theme.colors.textSubtle, maxWidth: 330 },
  emptySteps: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.space100,
    paddingTop: theme.spacing.space150,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.borderStrong,
  },
  emptyStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.textMuted,
  },
  stepDotActive: { backgroundColor: theme.colors.brand },
  stepLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    minWidth: 8,
    marginHorizontal: 6,
    backgroundColor: theme.colors.borderStrong,
  },
  stepLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 8,
    lineHeight: 12,
    letterSpacing: 0.35,
    color: theme.colors.textSubtle,
  },
});
