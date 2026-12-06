import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import LiquidButton from './LiquidButton';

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
        <LiquidButton
          label={action.label}
          accessibilityLabel={action.label}
          onPress={action.onPress}
          size="sm"
          backgroundColor="transparent"
          borderColor="transparent"
          textColor={theme.colors.link}
          activeTextColor={theme.colors.link}
          fillColor={theme.colors.backgroundSelected}
          labelFontSize={14}
          labelLineHeight={20}
          style={styles.action}
        />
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
    paddingHorizontal: theme.spacing.space100,
  },
});
