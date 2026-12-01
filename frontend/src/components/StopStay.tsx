// The "Stay" section of the stop detail screen: the named
// mid-band hotel for this stop, its nightly range and its
// season, from the bundled hotels in src/data/hotels.ts. When
// the hotel's price confidence is low, the note says the price
// is indicative instead of hiding the weak spot.
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { formatCostRange } from '../utils/itinerary';
import type { PlanHotel } from '../data/hotels';
import PlanSummaryRow from './PlanSummaryRow';
import SectionHeading from './SectionHeading';
import ShadowCard from './ShadowCard';

type StopStayProps = {
  hotel: PlanHotel;
};

export default function StopStay({ hotel }: StopStayProps) {
  return (
    <View>
      <SectionHeading title="Stay" testID="stop-detail-stay-heading" />
      <ShadowCard padding={theme.spacing.space050}>
        <PlanSummaryRow icon="bed-outline" label="Hotel" value={hotel.name} />
        <PlanSummaryRow
          icon="cash-outline"
          label="A night"
          value={formatCostRange(hotel.priceLowPkr, hotel.priceHighPkr)}
        />
        {hotel.season !== '' ? (
          <PlanSummaryRow
            icon="calendar-outline"
            label="Season"
            value={hotel.season}
            isLast
          />
        ) : null}
      </ShadowCard>
      {hotel.confidence === 'low' ? (
        <Text style={styles.note}>Hotel price is indicative.</Text>
      ) : null}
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
