import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import LiquidButton from './LiquidButton';

type Props = {
  issueDate?: string | null;
  pdfFilename?: string | null;
  onReload?: () => void;
  reloading?: boolean;
};

export default function DemoReplayBanner({
  issueDate,
  pdfFilename,
  onReload,
  reloading = false,
}: Props) {
  const hasSource = Boolean(issueDate || pdfFilename);
  return (
    <View style={styles.container} accessibilityLabel="Historical demo analysis. Not live.">
      <View style={styles.titleRow}>
        <Ionicons name="time-outline" size={20} color={theme.colors.information.text} />
        <Text style={styles.title}>Historical demo analysis — NOT LIVE</Text>
      </View>
      <Text style={styles.body}>
        These results come from bundled historical PDF notices and synthetic demo trips. Reloading checks this local demo dataset, not a live NDMA feed.
      </Text>
      {hasSource ? (
        <View style={styles.sourceBlock}>
          <Text style={styles.source}>
            {issueDate ? `Advisory issued: ${issueDate}` : 'Historical advisory source'}
            {pdfFilename ? ` · Source: ${pdfFilename}` : ''}
          </Text>
        </View>
      ) : null}
      {onReload ? (
        <LiquidButton
          testID="reload-demo"
          accessibilityLabel="Reload local demo data"
          label={reloading ? 'Reloading…' : 'Reload demo'}
          icon="refresh-outline"
          variant="default"
          size="sm"
          backgroundColor={theme.colors.surface}
          borderColor={theme.colors.border}
          textColor={theme.colors.text}
          activeTextColor={theme.colors.text}
          fillColor={theme.colors.mutedStrong}
          disabled={reloading}
          onPress={onReload}
          style={styles.reloadButton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    padding: 16,
    borderRadius: 16,
    backgroundColor: theme.colors.information.background,
    borderWidth: 1,
    borderColor: theme.colors.information.border,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { ...theme.typography.heading, color: theme.colors.text, flex: 1 },
  body: { ...theme.typography.bodySmall, color: theme.colors.text, paddingLeft: 29 },
  sourceBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    paddingTop: 9,
    marginTop: 2,
  },
  source: { ...theme.typography.caption, color: theme.colors.text },
  reloadButton: { alignSelf: 'flex-start', paddingHorizontal: 13 },
});
