import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

// The app's primary button: a full pill, brand blue, white label,
// with a soft blue shadow under it. The pill shape and the coloured
// shadow are what make it read as a modern app button rather than a
// flat rectangle. Pressing it darkens the fill and compresses it
// slightly, so the tap is felt as well as seen.
//
// The label is a Text inside a View, not a bare Text in the
// Pressable, so the label can sit beside an optional icon.
type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  testID?: string;
  accessibilityLabel?: string;
};

export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  icon,
  testID,
  accessibilityLabel,
}: PrimaryButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled ? styles.buttonDisabled : null,
        pressed && !disabled ? styles.buttonPressed : null,
      ]}
    >
      <View style={styles.inner}>
        {icon !== undefined ? (
          <Ionicons
            name={icon}
            size={20}
            color={disabled ? theme.wizard.nextDisabledText : theme.colors.textInverse}
          />
        ) : null}
        <Text
          style={[styles.label, disabled ? styles.labelDisabled : null]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: theme.wizard.nextButtonHeight,
    backgroundColor: theme.colors.brand,
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.space300,
    shadowColor: theme.elevation.brand.color,
    shadowOpacity: theme.elevation.brand.opacity,
    shadowRadius: theme.elevation.brand.radius,
    shadowOffset: { width: 0, height: theme.elevation.brand.offsetY },
    elevation: theme.elevation.brand.elevation,
  },
  buttonDisabled: {
    backgroundColor: theme.wizard.nextDisabledBackground,
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonPressed: {
    backgroundColor: theme.colors.brandPressed,
    transform: [{ scale: theme.motion.pressScale }],
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space100,
  },
  label: {
    ...theme.typography.buttonLabel,
    color: theme.colors.textInverse,
  },
  labelDisabled: {
    color: theme.wizard.nextDisabledText,
  },
});
