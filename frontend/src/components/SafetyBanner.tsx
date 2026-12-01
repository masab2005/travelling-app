// The safety banner at the top of the plan screen. It answers
// one question before anything else: is my trip safe right now?
// The title is the verdict and the body is the reason in plain
// words. Body copy stays in neutral text on the tinted panel,
// per DESIGN.md: the colour carries the meaning, the words say
// it. The grey "No advisory data yet" state is a quiet panel,
// not a warning: no data is a neutral fact, not a danger.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { BannerState, BannerSummary } from '../utils/safety';

const BANNER_STYLE: Record<
  BannerState,
  {
    background: string;
    icon: 'checkmark-circle' | 'alert-circle' | 'warning' | 'time-outline';
    iconColor: string;
  }
> = {
  safe: {
    background: theme.colors.success.background,
    icon: 'checkmark-circle',
    iconColor: theme.colors.success.icon,
  },
  watch: {
    background: theme.colors.warning.background,
    icon: 'alert-circle',
    iconColor: theme.colors.warning.icon,
  },
  alert: {
    background: theme.colors.danger.background,
    icon: 'warning',
    iconColor: theme.colors.danger.icon,
  },
  nodata: {
    background: theme.colors.muted,
    icon: 'time-outline',
    iconColor: theme.colors.textSubtle,
  },
};

type SafetyBannerProps = {
  summary: BannerSummary;
  testID?: string;
};

export default function SafetyBanner({ summary, testID }: SafetyBannerProps) {
  const style = BANNER_STYLE[summary.state];
  return (
    <View
      testID={testID}
      style={[styles.banner, { backgroundColor: style.background }]}
    >
      <Ionicons name={style.icon} size={22} color={style.iconColor} />
      <View style={styles.text}>
        <Text testID="safety-banner-title" style={styles.title}>
          {summary.title}
        </Text>
        <Text style={styles.body}>{summary.body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.space150,
    borderRadius: theme.radius.surface,
    padding: theme.spacing.space200,
  },
  text: {
    flex: 1,
    gap: theme.spacing.space050,
  },
  title: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  body: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
  },
});
