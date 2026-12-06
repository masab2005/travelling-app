// The budget bar at the bottom of the plan screen: the estimated
// trip total against the budget the user set in the wizard. The
// total is a range, so the bar shows the range: solid brand up to
// the low end, a soft brand extension to the high end, both
// capped at the budget. The verdict word is never colour alone:
// an icon and the words say it.
//
// The total and the budget are both per person: the wizard budget
// is compared as a per-person budget because the wizard's
// per-day line divides the budget by days only, matching the
// per-person day costs in the dataset.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import {
  BUDGET_VERDICT_WORD,
  budgetVerdict,
  formatCostRange,
} from '../utils/itinerary';
import { formatPkr } from '../utils/budget';
import ShadowCard from './ShadowCard';

const VERDICT_STYLE = {
  within: { icon: 'checkmark-circle' as const, color: theme.colors.success.icon },
  maybe: { icon: 'alert-circle' as const, color: theme.colors.warning.icon },
  over: { icon: 'warning' as const, color: theme.colors.danger.icon },
} as const;

type BudgetBarProps = {
  totalLowPkr: number;
  totalHighPkr: number;
  budgetPkr: number;
  testID?: string;
};

export default function BudgetBar({
  totalLowPkr,
  totalHighPkr,
  budgetPkr,
  testID,
}: BudgetBarProps) {
  const verdict = budgetVerdict(totalLowPkr, totalHighPkr, budgetPkr);
  const verdictStyle = VERDICT_STYLE[verdict];
  // The bar is a share of the budget, capped at full width so an
  // over-budget trip fills the track instead of overflowing it.
  const lowShare =
    budgetPkr > 0 ? Math.min(totalLowPkr / budgetPkr, 1) : 0;
  const highShare =
    budgetPkr > 0 ? Math.min(totalHighPkr / budgetPkr, 1) : 0;
  return (
    <ShadowCard testID={testID}>
      <Text style={styles.label}>Estimated total</Text>
      <Text testID="budget-total" style={styles.total}>
        {formatCostRange(totalLowPkr, totalHighPkr)}
      </Text>
      <Text style={styles.budget}>
        {`Your budget PKR ${formatPkr(budgetPkr)}`}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${lowShare * 100}%` }]} />
        <View
          style={[
            styles.fillSoft,
            { width: `${Math.max(highShare - lowShare, 0) * 100}%` },
          ]}
        />
      </View>
      <View style={styles.verdictRow}>
        <Ionicons
          name={verdictStyle.icon}
          size={16}
          color={verdictStyle.color}
        />
        <Text testID="budget-verdict" style={styles.verdict}>
          {BUDGET_VERDICT_WORD[verdict]}
        </Text>
      </View>
      <Text style={styles.note}>
        Per person. Entry fees are not included.
      </Text>
    </ShadowCard>
  );
}

const styles = StyleSheet.create({
  label: {
    ...theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.textSubtle,
  },
  total: {
    ...theme.typography.metric,
    color: theme.colors.text,
    marginTop: theme.spacing.space050,
  },
  budget: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
  track: {
    flexDirection: 'row',
    height: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.muted,
    overflow: 'hidden',
    marginTop: theme.spacing.space200,
  },
  fill: {
    backgroundColor: theme.colors.brand,
  },
  fillSoft: {
    backgroundColor: theme.colors.brandSoft,
  },
  verdictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space050,
    marginTop: theme.spacing.space150,
  },
  verdict: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    color: theme.colors.text,
  },
  note: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
});
