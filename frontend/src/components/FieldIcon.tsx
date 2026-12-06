import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { theme } from '../theme';

// The leading icon inside a field: a brand-tinted disc with a brand
// glyph. It used to be a near-black circle, which put a dot of black
// in every field on the auth screens; the tint does the same job of
// marking the field without adding weight. The icon is decorative:
// the field itself carries the accessible name.
type FieldIconProps = {
  name: keyof typeof Ionicons.glyphMap;
  testID: string;
};

export default function FieldIcon({ name, testID }: FieldIconProps) {
  return (
    <View
      testID={testID}
      style={styles.circle}
      importantForAccessibility="no"
      accessibilityElementsHidden
    >
      <Ionicons
        name={name}
        size={theme.auth.fieldIconGlyph}
        color={theme.colors.textInverse}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: theme.auth.fieldIconSize,
    height: theme.auth.fieldIconSize,
    borderRadius: theme.radius.full,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
