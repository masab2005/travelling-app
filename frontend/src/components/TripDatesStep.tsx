import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { tripDays } from '../utils/date';
import DateRangeCalendar from './DateRangeCalendar';

// Setup step 2: a calendar for picking a start and end date, and
// the trip length under it once both are picked. The length counts
// inclusively: 12-16 Dec is 5 days, the same as the sample trips
// (12-18 Dec is 7 days). The question lives in the wizard's ink
// band; the wizard's own scroll view handles a six-week month, so
// this step no longer nests a second scroll view.
type TripDatesStepProps = {
  startDate: string | null;
  endDate: string | null;
  onDatesChange: (startDate: string | null, endDate: string | null) => void;
};

export default function TripDatesStep({
  startDate,
  endDate,
  onDatesChange,
}: TripDatesStepProps) {
  return (
    <View>
      <DateRangeCalendar
        startDate={startDate}
        endDate={endDate}
        onDatesChange={onDatesChange}
      />
      {startDate !== null && endDate !== null ? (
        <Text testID="trip-length" style={styles.tripLength}>
          {`${tripDays(startDate, endDate)} days`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tripLength: {
    ...theme.typography.metric,
    color: theme.colors.text,
    marginTop: theme.spacing.space300,
  },
});
