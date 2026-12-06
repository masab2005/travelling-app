import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { DemoTrip } from '../services/demo-trips';
import {
  destinationName,
  tripDateRange,
} from '../utils/advisory-presentation';
import PredictionLozenge from './PredictionLozenge';

type AlertDetailHeaderProps = {
  trip: DemoTrip;
  destinationCount: number;
  onBack: () => void;
};

export default function AlertDetailHeader({
  trip,
  destinationCount,
  onBack,
}: AlertDetailHeaderProps) {
  return (
    <View style={styles.container}>
      <Pressable
        testID="alert-detail-back"
        accessibilityRole="button"
        accessibilityLabel="Back to alerts"
        onPress={onBack}
        style={styles.backButton}
      >
        <Ionicons name="arrow-back" size={20} color={theme.colors.text} />
        <Text style={styles.backText}>Alerts</Text>
      </Pressable>

      <Text style={styles.eyebrow}>Historical demo analysis · NOT LIVE</Text>
      <Text style={styles.title} accessibilityRole="header">
        {trip.trip_name}
      </Text>
      <View style={styles.tripMeta}>
        <Ionicons
          name="calendar-outline"
          size={16}
          color={theme.colors.textSubtle}
        />
        <Text style={styles.mutedText}>{tripDateRange(trip)}</Text>
      </View>
      <View style={styles.tripMeta}>
        <Ionicons
          name="location-outline"
          size={16}
          color={theme.colors.textSubtle}
        />
        <Text style={styles.mutedText}>
          {trip.destination_ids.map(destinationName).join(' · ')}
        </Text>
      </View>

      <View
        testID="alert-detail-status"
        style={[
          styles.statusPanel,
          trip.status === 'alert' ? styles.alertPanel : styles.cautionPanel,
        ]}
      >
        <View style={styles.statusHeading}>
          <PredictionLozenge label={trip.status === 'alert' ? 2 : 1} />
          <Text style={styles.statusTitle}>
            {trip.status === 'alert'
              ? 'Consider changing this part of your trip'
              : 'Keep your plans flexible'}
          </Text>
        </View>
        <Text style={styles.statusBody}>
          {trip.status === 'alert'
            ? 'Travel conditions could make these stops difficult or unsafe.'
            : 'Weather may affect your journey at these stops.'}
        </Text>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Stops to review</Text>
        <Text style={styles.sectionCaption}>
          {destinationCount} {destinationCount === 1 ? 'stop' : 'stops'}{' '}
          affected
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.space150,
    marginBottom: theme.spacing.space200,
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space100,
    paddingRight: theme.spacing.space200,
  },
  backText: {
    ...theme.typography.secondary,
    color: theme.colors.text,
    fontWeight: '600',
  },
  eyebrow: {
    ...theme.typography.label,
    color: theme.colors.brand,
  },
  title: {
    ...theme.typography.question,
    color: theme.colors.text,
    marginTop: -theme.spacing.space100,
  },
  tripMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space100,
  },
  mutedText: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
  statusPanel: {
    borderRadius: theme.radius.surface,
    padding: theme.spacing.space200,
    gap: theme.spacing.space100,
    marginTop: theme.spacing.space050,
  },
  alertPanel: {
    backgroundColor: theme.colors.danger.background,
  },
  cautionPanel: {
    backgroundColor: theme.colors.warning.background,
  },
  statusHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.space100,
  },
  statusTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
    flexShrink: 1,
  },
  statusBody: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.spacing.space100,
    marginTop: theme.spacing.space100,
  },
  sectionTitle: {
    ...theme.typography.sectionTitle,
    color: theme.colors.text,
  },
  sectionCaption: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
});
