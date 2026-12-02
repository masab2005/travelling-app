import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { DemoTrip } from '../services/demo-trips';
import PrimaryButton from './PrimaryButton';

type AlertDetailFooterProps = {
  trip: DemoTrip;
  onRepair: () => void;
};

export default function AlertDetailFooter({
  trip,
  onRepair,
}: AlertDetailFooterProps) {
  return (
    <View style={styles.container}>
      <View style={styles.sourceCard}>
        <Ionicons
          name="document-text-outline"
          size={19}
          color={theme.colors.textSubtle}
        />
        <View style={styles.sourceCopy}>
          <Text style={styles.sourceTitle}>Travel notice</Text>
          {trip.advisory_issue_date !== null ? (
            <Text style={styles.sourceValue}>
              Published {trip.advisory_issue_date}
            </Text>
          ) : (
            <Text style={styles.sourceValue}>
              Based on a saved travel notice
            </Text>
          )}
        </View>
      </View>

      <View style={styles.travelSafetyNote}>
        <Ionicons
          name="information-circle-outline"
          size={18}
          color={theme.colors.information.icon}
        />
        <Text style={styles.travelSafetyNoteText}>
          Check the latest official road and weather updates before you travel.
        </Text>
      </View>

      <PrimaryButton
        testID="alert-repair-button"
        label="Repair my trip"
        icon="git-compare-outline"
        onPress={onRepair}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.space150,
    marginTop: theme.spacing.space200,
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space150,
    borderRadius: theme.radius.control,
    backgroundColor: theme.colors.muted,
    padding: theme.spacing.space200,
  },
  sourceCopy: {
    flex: 1,
    gap: theme.spacing.space050,
  },
  sourceTitle: {
    ...theme.typography.label,
    color: theme.colors.text,
  },
  sourceValue: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  travelSafetyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space100,
  },
  travelSafetyNoteText: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    flex: 1,
  },
});
