import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import type { DemoTrip } from '../services/demo-trips';
import {
  alertDestinations,
  destinationName,
  presentedTripStatus,
  tripDateRange,
} from '../utils/advisory-presentation';
import GlassLayer from './GlassLayer';
import PredictionLozenge from './PredictionLozenge';

type AlertTripCardProps = {
  trip: DemoTrip;
  onPress: (tripId: string) => void;
};

function evidencePreview(text: string): string {
  const cleanText = text.replace(/\s+/g, ' ').trim();
  if (cleanText.length <= 100) return cleanText;
  return `${cleanText.slice(0, 97).trimEnd()}…`;
}

function AlertTripCard({ trip, onPress }: AlertTripCardProps) {
  const affectedDestinations = alertDestinations(trip);
  const status = presentedTripStatus(trip);
  const firstEvidence = affectedDestinations.flatMap(([, assessment]) => assessment.evidence)[0];
  const placeSummary = affectedDestinations.map(([id]) => destinationName(id)).join(' · ');
  const unavailable = status === 'unavailable';

  return (
    <Pressable
      testID={`alert-trip-${trip.trip_id}`}
      accessibilityRole="button"
      accessibilityLabel={`${trip.trip_name}, ${unavailable ? 'assessment unavailable' : `${status}, ${placeSummary}`}`}
      onPress={() => onPress(trip.trip_id)}
      style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
    >
      <GlassLayer />
      <View style={styles.topRow}>
        {unavailable ? (
          <View style={styles.unavailableBadge}>
            <Ionicons name="help-circle-outline" size={14} color={theme.colors.textSubtle} />
            <Text style={styles.unavailableLabel}>Assessment unavailable</Text>
          </View>
        ) : (
          <PredictionLozenge label={status === 'alert' ? 2 : 1} />
        )}
        <Text style={styles.placesCount}>
          {unavailable
            ? tripDateRange(trip)
            : `${affectedDestinations.length} ${affectedDestinations.length === 1 ? 'stop' : 'stops'} to review`}
        </Text>
      </View>

      <Text style={styles.title} numberOfLines={2}>{trip.trip_name}</Text>

      {!unavailable ? (
        <View style={styles.metadata}>
          <View style={styles.metadataRow}>
            <Ionicons name="location-outline" size={15} color={theme.colors.brand} />
            <Text style={styles.metadataText} numberOfLines={1}>{placeSummary}</Text>
          </View>
          <View style={styles.metadataRow}>
            <Ionicons name="calendar-outline" size={15} color={theme.colors.textMuted} />
            <Text style={styles.dateText}>{tripDateRange(trip)}</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.segment}>
          No processed advisory covers these dates or destinations.
        </Text>
      )}

      {firstEvidence && !unavailable ? (
        <View style={styles.evidenceBox}>
          <View style={styles.evidenceHeading}>
            <Ionicons name="document-text-outline" size={14} color={theme.colors.textSubtle} />
            <Text style={styles.evidenceLabel}>Model excerpt</Text>
          </View>
          <Text style={styles.excerpt} numberOfLines={2}>
            {evidencePreview(firstEvidence.text)}
          </Text>
        </View>
      ) : null}

      {unavailable ? (
        <Text style={styles.neutralNote}>No assessment is not a clear-condition finding.</Text>
      ) : null}

      <View style={styles.footer}>
        <Text style={[styles.footerText, unavailable ? styles.footerNeutral : null]}>
          {unavailable ? 'View assessment details' : 'View classification and evidence'}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={unavailable ? theme.colors.textSubtle : theme.colors.brand}
        />
      </View>
    </Pressable>
  );
}

export default memo(AlertTripCard);

const styles = StyleSheet.create({
  card: {
    backgroundColor: GLASS_SURFACE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: GLASS_RIM,
    overflow: 'hidden',
    padding: 15,
    gap: 9,
    shadowColor: '#4A3228',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  cardPressed: { transform: [{ scale: theme.motion.pressScale }] },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  unavailableBadge: {
    minHeight: 28,
    alignSelf: 'flex-start',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.muted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unavailableLabel: { ...theme.typography.caption, fontFamily: 'Poppins-Medium', color: theme.colors.text },
  placesCount: { ...theme.typography.caption, color: theme.colors.textSubtle },
  title: { ...theme.typography.heading, color: theme.colors.text, marginTop: 1 },
  metadata: { gap: 4 },
  metadataRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  metadataText: { ...theme.typography.secondary, color: theme.colors.text, flexShrink: 1 },
  dateText: { ...theme.typography.caption, color: theme.colors.textSubtle },
  segment: { ...theme.typography.secondary, color: theme.colors.textSubtle },
  evidenceBox: {
    padding: 10,
    gap: 5,
    borderRadius: theme.radius.control,
    backgroundColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.035)' : 'rgba(184,92,67,0.045)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.mode === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(184,92,67,0.12)',
  },
  evidenceHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  evidenceLabel: { ...theme.typography.caption, color: theme.colors.textSubtle, fontFamily: 'Poppins-Medium' },
  excerpt: { ...theme.typography.secondary, color: theme.colors.text, lineHeight: 20 },
  neutralNote: { ...theme.typography.caption, color: theme.colors.textSubtle },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.hairline,
    marginTop: 1,
    paddingTop: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerText: { ...theme.typography.label, color: theme.colors.brand },
  footerNeutral: { color: theme.colors.textSubtle },
});
