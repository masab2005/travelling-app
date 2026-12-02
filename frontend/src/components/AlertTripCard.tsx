import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { DemoTrip } from '../services/demo-trips';
import {
  alertDestinations,
  destinationName,
  tripDateRange,
  tripSafetyForStatus,
} from '../utils/advisory-presentation';
import StatusLozenge from './StatusLozenge';

type AlertTripCardProps = {
  trip: DemoTrip;
  onPress: (tripId: string) => void;
};

function AlertTripCard({ trip, onPress }: AlertTripCardProps) {
  const affectedDestinations = alertDestinations(trip);
  const destinationSummary = affectedDestinations
    .map(([id]) => destinationName(id))
    .join(' · ');

  return (
    <Pressable
      testID={`alert-trip-${trip.trip_id}`}
      accessibilityRole="button"
      accessibilityLabel={`${trip.trip_name}, ${trip.status}, ${destinationSummary}`}
      onPress={() => onPress(trip.trip_id)}
      style={({ pressed }) => [
        styles.card,
        pressed ? styles.cardPressed : null,
      ]}
    >
      <View style={styles.topRow}>
        <StatusLozenge safety={tripSafetyForStatus(trip.status)} />
        <Text style={styles.placesCount}>
          {affectedDestinations.length}{' '}
          {affectedDestinations.length === 1 ? 'stop' : 'stops'} to review
        </Text>
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {trip.trip_name}
      </Text>
      <View style={styles.metaRow}>
        <Ionicons
          name="calendar-outline"
          size={16}
          color={theme.colors.textSubtle}
        />
        <Text style={styles.metaText}>{tripDateRange(trip)}</Text>
      </View>
      <View style={styles.metaRow}>
        <Ionicons
          name="location-outline"
          size={16}
          color={theme.colors.textSubtle}
        />
        <Text style={styles.metaText} numberOfLines={2}>
          {destinationSummary}
        </Text>
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>See what this means</Text>
        <Ionicons
          name="arrow-forward"
          size={17}
          color={theme.colors.brand}
          accessibilityElementsHidden
        />
      </View>
    </Pressable>
  );
}

export default memo(AlertTripCard);

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    padding: theme.spacing.space200,
    gap: theme.spacing.space100,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  cardPressed: {
    transform: [{ scale: theme.motion.pressScale }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.space100,
  },
  placesCount: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  title: {
    ...theme.typography.heading,
    color: theme.colors.text,
    marginTop: theme.spacing.space050,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space100,
  },
  metaText: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    flex: 1,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.hairline,
    marginTop: theme.spacing.space050,
    paddingTop: theme.spacing.space150,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerText: {
    ...theme.typography.label,
    color: theme.colors.brand,
  },
});
