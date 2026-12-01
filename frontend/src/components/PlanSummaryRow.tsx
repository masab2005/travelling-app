import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

// One labelled row inside the plan's details card: a quiet icon, the
// label, and the value on the right. Rows share one card with
// hairline dividers rather than floating as separate cards, so the
// plan reads as one object with parts, not five unrelated boxes.
// The icon is decorative: the label text is the meaning.
type PlanSummaryRowProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  valueTestID?: string;
  isLast?: boolean;
};

export default function PlanSummaryRow({
  icon,
  label,
  value,
  valueTestID,
  isLast = false,
}: PlanSummaryRowProps) {
  return (
    <View style={[styles.row, isLast ? null : styles.divider]}>
      <View style={styles.iconWrap} accessibilityElementsHidden>
        <Ionicons name={icon} size={16} color={theme.colors.textSubtle} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text testID={valueTestID} style={styles.value} numberOfLines={3}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space100,
    paddingVertical: theme.spacing.space150,
    minHeight: 48,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
  },
  iconWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
    flexShrink: 0,
    paddingTop: 2,
  },
  value: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    color: theme.colors.text,
    flex: 1,
    textAlign: 'right',
    paddingTop: 2,
  },
});
