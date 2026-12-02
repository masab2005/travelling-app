import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

type AlertsListHeaderProps = {
  tripCount: number;
  alertCount: number;
  cautionCount: number;
};

export default function AlertsListHeader({
  tripCount,
  alertCount,
  cautionCount,
}: AlertsListHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>Travel safety</Text>
      <Text style={styles.title} accessibilityRole="header">
        Alerts
      </Text>
      <Text style={styles.subtitle}>
        Weather updates that may affect your trips.
      </Text>
      <View style={styles.summary}>
        <View style={styles.summaryMark}>
          <Ionicons
            name="pulse-outline"
            size={20}
            color={theme.colors.brand}
          />
        </View>
        <View style={styles.summaryText}>
          <Text style={styles.summaryTitle}>
            {tripCount === 0
              ? 'No trips need attention'
              : `${tripCount} ${tripCount === 1 ? 'trip' : 'trips'} to check`}
          </Text>
          <Text style={styles.summaryDetail}>
            {alertCount} red alert · {cautionCount} caution
          </Text>
        </View>
      </View>
      <Text style={styles.sectionTitle}>Your travel updates</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.space200,
  },
  eyebrow: {
    ...theme.typography.label,
    color: theme.colors.brand,
  },
  title: {
    ...theme.typography.display,
    color: theme.colors.text,
    marginTop: theme.spacing.space050,
  },
  subtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space150,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.surface,
    padding: theme.spacing.space200,
    marginTop: theme.spacing.space200,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  summaryMark: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: {
    flex: 1,
  },
  summaryTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  summaryDetail: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
  sectionTitle: {
    ...theme.typography.sectionTitle,
    color: theme.colors.text,
    marginTop: theme.spacing.space300,
    marginBottom: theme.spacing.space150,
  },
});
