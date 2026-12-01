// The "Plan B ready" tag on every stop. The flows document asks
// every stop to quietly show that a backup exists, so the user
// feels covered before anything goes wrong. It is a quiet tag,
// not a status lozenge: muted, with a shield icon and the words,
// so it never reads as a safety verdict. The repair itself comes
// later; this tag only says a backup is ready.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

type PlanBTagProps = {
  testID?: string;
};

export default function PlanBTag({ testID }: PlanBTagProps) {
  return (
    <View testID={testID} style={styles.tag}>
      <Ionicons
        name="shield-checkmark-outline"
        size={14}
        color={theme.colors.textSubtle}
      />
      <Text style={styles.word}>Plan B ready</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.muted,
    paddingVertical: theme.spacing.space050,
    paddingHorizontal: theme.spacing.space100,
    gap: theme.spacing.space050,
  },
  word: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    lineHeight: theme.typography.caption.lineHeight,
    color: theme.colors.textSubtle,
  },
});
