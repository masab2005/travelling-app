import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import PrimaryButton from './PrimaryButton';

// The designed empty state, used wherever there is nothing to show
// yet. DESIGN.md asks for an icon or heading, an explanation, and an
// explicit next step, never "No data" alone. The icon sits in an ink
// disc so an empty screen still has one strong shape on it, which is
// the difference between "empty" and "unfinished".
type EmptyStateProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  heading: string;
  body: string;
  // Optional: when the screen already shows its primary action
  // directly above the empty area, repeating the button here would
  // be two competing primary actions. Omit both props then.
  actionLabel?: string;
  onPress?: () => void;
  testID?: string;
  actionTestID?: string;
};

export default function EmptyState({
  icon,
  heading,
  body,
  actionLabel,
  onPress,
  testID,
  actionTestID,
}: EmptyStateProps) {
  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.disc} accessibilityElementsHidden>
        <Ionicons name={icon} size={28} color={theme.colors.textOnBrand} />
      </View>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.body}>{body}</Text>
      {actionLabel !== undefined && onPress !== undefined ? (
        <View style={styles.action}>
          <PrimaryButton
            label={actionLabel}
            onPress={onPress}
            testID={actionTestID}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: theme.spacing.space500,
    paddingHorizontal: theme.home.screenMargin,
  },
  disc: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.backgroundBrandBold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.space300,
  },
  heading: {
    ...theme.typography.sectionTitle,
    color: theme.colors.text,
    textAlign: 'center',
  },
  body: {
    ...theme.typography.body,
    color: theme.colors.textSubtle,
    textAlign: 'center',
    marginTop: theme.spacing.space100,
    maxWidth: 320,
  },
  action: {
    alignSelf: 'center',
    width: '100%',
    marginTop: theme.spacing.space300,
    maxWidth: 320,
  },
});
