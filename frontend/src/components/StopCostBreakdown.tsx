// The "Cost breakdown" section of the stop detail screen: food,
// hotel and car for this stop, then the per-day figure and the
// stop total, all per person and all as ranges, per the planner
// rules spec section 1. Entry fees are never in the totals, and
// the note under the card says so.
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { formatPkr } from '../utils/budget';
import { formatCostRange } from '../utils/itinerary';
import type { ItineraryStop } from '../types/itinerary';
import PlanSummaryRow from './PlanSummaryRow';
import SectionHeading from './SectionHeading';
import ShadowCard from './ShadowCard';

type StopCostBreakdownProps = {
  stop: ItineraryStop;
};

export default function StopCostBreakdown({ stop }: StopCostBreakdownProps) {
  return (
    <View>
      <SectionHeading
        title="Cost breakdown"
        testID="stop-detail-cost-heading"
      />
      <ShadowCard padding={theme.spacing.space050}>
        <PlanSummaryRow
          icon="restaurant-outline"
          label="Food"
          value={`PKR ${formatPkr(stop.breakdown.foodPkr)}`}
        />
        <PlanSummaryRow
          icon="bed-outline"
          label="Hotel"
          value={formatCostRange(
            stop.breakdown.hotelLowPkr,
            stop.breakdown.hotelHighPkr,
          )}
        />
        <PlanSummaryRow
          icon="car-outline"
          label="Car"
          value={formatCostRange(
            stop.breakdown.carLowPkr,
            stop.breakdown.carHighPkr,
          )}
        />
        <PlanSummaryRow
          icon="time-outline"
          label="Per day"
          value={formatCostRange(stop.dayCostLowPkr, stop.dayCostHighPkr)}
        />
        <PlanSummaryRow
          icon="wallet-outline"
          label="Stop total"
          value={formatCostRange(stop.totalLowPkr, stop.totalHighPkr)}
          isLast
        />
      </ShadowCard>
      <Text style={styles.note}>
        Per person. Entry fees are not included.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space100,
  },
});
