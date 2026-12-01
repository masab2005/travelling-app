import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

// A section title with an optional quiet action on the right. Before
// this, every screen wrote its own "Your trips" line and its own
// spacing, which is how whitespace became uniform. One component
// means one rhythm: the section title is the only text at this size
// and weight, and the action is a link, not a second primary.
type SectionHeadingProps = {
  title: string;
  action?: { label: string; onPress: () => void };
  testID?: string;
};

export default function SectionHeading({
  title,
  action,
  testID,
}: SectionHeadingProps) {
  return (
    <View style={styles.row}>
      <Text testID={testID} style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {action !== undefined ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          style={styles.action}
        >
          <Text style={styles.actionLabel}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.space150,
    minHeight: 32,
  },
  title: {
    ...theme.typography.sectionTitle,
    color: theme.colors.text,
    flexShrink: 1,
  },
  action: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: theme.spacing.space100,
  },
  actionLabel: {
    ...theme.typography.secondary,
    fontWeight: '600',
    color: theme.colors.link,
  },
});
