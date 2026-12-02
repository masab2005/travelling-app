import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { TripSafety } from '../types/trip';

// The safety lozenge, shared by the Home cards and trip cards so the
// same trip status never renders two different ways. Status is never
// colour alone: a role icon, the word, and a soft fill. This is one
// of the two places vivid colour is allowed, and it means exactly
// one thing: how safe the trip is for its dates.
//
// 'nodata' is the grey state from the planner rules spec: the trip
// dates fall outside the advisory window, so the stop is never
// shown green. It is a plan-screen state, not a Home trip state,
// so TripSafety itself is unchanged and the lozenge simply accepts
// the extra value.
export const SAFETY_WORD: Record<TripSafety | 'nodata', string> = {
  safe: 'Safe',
  watch: 'Caution',
  alert: 'Red alert',
  nodata: 'No data yet',
};

const SAFETY_ROLE = {
  safe: theme.colors.success,
  watch: theme.colors.warning,
  alert: theme.colors.danger,
  // Grey on purpose: no advisory data is a neutral fact, not a
  // warning, and it must never read as green.
  nodata: {
    background: theme.colors.muted,
    textBolder: theme.colors.textSubtle,
    icon: theme.colors.textMuted,
  },
} as const;

const SAFETY_ICON: Record<
  TripSafety | 'nodata',
  'checkmark-circle' | 'alert-circle' | 'warning' | 'help-circle'
> = {
  safe: 'checkmark-circle',
  watch: 'alert-circle',
  alert: 'warning',
  nodata: 'help-circle',
};

type StatusLozengeProps = {
  safety: TripSafety | 'nodata';
  // On a photo the tint would sit on an unpredictable background, so
  // the photo variant uses a frosted white pill with the role icon
  // in colour and the word in dark text.
  tone?: 'light' | 'photo';
  testID?: string;
};

export default function StatusLozenge({
  safety,
  tone = 'light',
  testID,
}: StatusLozengeProps) {
  const role = SAFETY_ROLE[safety];
  const isPhoto = tone === 'photo';
  return (
    <View
      testID={testID}
      style={[
        styles.lozenge,
        isPhoto
          ? styles.lozengePhoto
          : { backgroundColor: role.background },
      ]}
    >
      <Ionicons
        name={SAFETY_ICON[safety]}
        size={14}
        color={role.icon}
      />
      <Text
        style={[
          styles.word,
          { color: isPhoto ? theme.colors.text : role.textBolder },
        ]}
      >
        {SAFETY_WORD[safety]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lozenge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: theme.radius.full,
    paddingVertical: theme.spacing.space050,
    paddingHorizontal: theme.spacing.space100,
    gap: theme.spacing.space050,
  },
  // Frosted white over a photo: opaque white with a soft shadow, so
  // the word holds its contrast on any image under it.
  lozengePhoto: {
    backgroundColor: theme.colors.surface,
    shadowColor: theme.elevation.control.color,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  word: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    lineHeight: theme.typography.caption.lineHeight,
  },
});
