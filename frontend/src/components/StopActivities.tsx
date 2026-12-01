// The "Things to do" section of the stop detail screen: the
// activities for this stop, each with its hours and its entry
// fee. A blank fee reads "Fee not listed", never "free", and a
// "1 day" activity reads "Full day": both labels come from
// src/utils/activities.ts, which owns the dataset quirks.
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import type { Activity } from '../data/activities';
import {
  activityFeeLabel,
  activityHoursLabel,
} from '../utils/activities';
import SectionHeading from './SectionHeading';
import ShadowCard from './ShadowCard';

type StopActivitiesProps = {
  activities: Activity[];
};

export default function StopActivities({ activities }: StopActivitiesProps) {
  return (
    <View>
      <SectionHeading
        title="Things to do"
        testID="stop-detail-activities-heading"
      />
      {activities.length > 0 ? (
        <ShadowCard padding={theme.spacing.space050}>
          {activities.map((activity, activityIndex) => {
            const hours = activityHoursLabel(activity);
            const meta = [hours, activityFeeLabel(activity)]
              .filter((part) => part !== null)
              .join(' · ');
            return (
              <View
                key={activity.id}
                testID={`stop-detail-activity-${activity.id}`}
                style={[
                  styles.row,
                  activityIndex === activities.length - 1
                    ? null
                    : styles.divider,
                ]}
              >
                <Text style={styles.name}>{activity.name}</Text>
                <Text style={styles.meta}>{meta}</Text>
              </View>
            );
          })}
        </ShadowCard>
      ) : (
        <Text style={styles.emptyText}>
          No activities listed for this stop.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: theme.spacing.space200,
    paddingVertical: theme.spacing.space150,
    gap: theme.spacing.space050,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairline,
  },
  name: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  meta: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
  emptyText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
});
