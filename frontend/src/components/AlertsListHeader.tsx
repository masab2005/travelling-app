import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

type AlertsListHeaderProps = {
  tripCount: number;
  alertCount: number;
  cautionCount: number;
};

function Metric({ label, count, kind }: { label: string; count: number; kind: 'alert' | 'caution' }) {
  const semantic = kind === 'alert' ? theme.colors.danger : theme.colors.warning;
  return (
    <View style={[styles.metric, { backgroundColor: semantic.background, borderColor: semantic.border }]}>
      <Text style={[styles.metricLabel, { color: semantic.textBolder }]}>{label}</Text>
      <Text style={[styles.metricCount, { color: theme.colors.text }]}>
        {count} {count === 1 ? 'trip' : 'trips'}
      </Text>
    </View>
  );
}

export default function AlertsListHeader({
  tripCount,
  alertCount,
  cautionCount,
}: AlertsListHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.demoLabel}>
        <Ionicons name="time-outline" size={14} color={theme.colors.textSubtle} />
        <Text style={styles.demoText}>Historical demo · NOT LIVE</Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">Trips to review</Text>
      <Text style={styles.subtitle}>
        {tripCount === 0
          ? 'No Class 1 or Class 2 results in this sample.'
          : 'Historical model classifications from archived notices.'}
      </Text>
      <View style={styles.metricRow}>
        <Metric label="Caution · Class 1" count={cautionCount} kind="caution" />
        <Metric label="Alert · Class 2" count={alertCount} kind="alert" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10, marginBottom: 18 },
  demoLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  demoText: { ...theme.typography.caption, color: theme.colors.textSubtle, fontFamily: 'Poppins-Medium' },
  metricRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  metric: {
    flex: 1,
    minHeight: 68,
    borderRadius: 15,
    borderWidth: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  metricLabel: { ...theme.typography.caption, fontFamily: 'Poppins-Medium' },
  metricCount: { ...theme.typography.metric, fontSize: 22, lineHeight: 28 },
  title: { ...theme.typography.sectionTitle, color: theme.colors.text, marginTop: 2 },
  subtitle: { ...theme.typography.secondary, color: theme.colors.textSubtle },
});
