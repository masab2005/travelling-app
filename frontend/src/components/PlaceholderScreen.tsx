import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import PrimaryButton from './PrimaryButton';
import TravelWallpaper from './TravelWallpaper';

// The shell for a tab whose feature is not built yet. It is not a
// "coming soon" page: it says what the tab will do, gives one
// honest line about its current state, and offers the one action
// that already works. Used by My trips, Alerts and Settings until
// their real screens land, so no user ever meets build-order copy
// like "This screen is next."
type PlaceholderScreenProps = {
  heading: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  body: string;
  actionLabel: string;
  onAction: () => void;
};

export default function PlaceholderScreen({
  heading,
  icon,
  body,
  actionLabel,
  onAction,
}: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <TravelWallpaper />
      <View style={styles.content}>
        <View style={styles.disc} accessibilityElementsHidden>
          <Ionicons name={icon} size={28} color={theme.colors.textOnBrand} />
        </View>
        <Text style={styles.heading} accessibilityRole="header">
          {heading}
        </Text>
        <Text style={styles.body}>{body}</Text>
        <View style={styles.action}>
          <PrimaryButton label={actionLabel} onPress={onAction} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.canvas,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.home.screenMargin,
    paddingBottom: theme.tabs.contentBottomPadding,
    justifyContent: 'center',
    alignItems: 'center',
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
    ...theme.typography.display,
    color: theme.colors.text,
    textAlign: 'center',
  },
  body: {
    ...theme.typography.body,
    color: theme.colors.textSubtle,
    textAlign: 'center',
    marginTop: theme.spacing.space150,
    maxWidth: 320,
  },
  action: {
    alignSelf: 'stretch',
    marginTop: theme.spacing.space400,
    maxWidth: 320,
  },
});
