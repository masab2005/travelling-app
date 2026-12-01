import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { theme } from '../theme';
import FieldIcon from './FieldIcon';

// The full-name field, in the reference card's shape: a tall box with
// a leading icon, the field name as the placeholder. The box is 80% of
// the card width, centred, as in the reference; it is not edge to
// edge. There is no visible label above the field, as in the
// reference; that is a deliberate deviation from DESIGN.md's label
// rule, and the field keeps its accessible name through
// accessibilityLabel instead. Owns its own focus ring.
type NameFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  invalid: boolean;
  onSubmitEditing: () => void;
};

export default function NameField({
  value,
  onChangeText,
  invalid,
  onSubmitEditing,
}: NameFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.box,
        focused && styles.inputFocused,
        invalid && styles.inputInvalid,
      ]}
    >
      <FieldIcon name="person" testID="name-field-icon" />
      <TextInput
        testID="name-field"
        accessibilityLabel="Full name"
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCapitalize="words"
        autoCorrect={false}
        textContentType="name"
        autoComplete="name"
        returnKeyType="next"
        onSubmitEditing={onSubmitEditing}
        placeholder="Full name"
        placeholderTextColor={theme.colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space150,
    width: theme.auth.fieldWidth,
    alignSelf: 'center',
    backgroundColor: theme.colors.field,
    borderWidth: 2,
    borderColor: theme.colors.field,
    borderRadius: theme.radius.control,
    minHeight: theme.auth.fieldHeight,
    paddingHorizontal: theme.spacing.space150,
    marginBottom: theme.spacing.space200,
  },
  input: {
    ...theme.typography.body,
    color: theme.colors.text,
    flex: 1,
    // As in PasswordField: without minWidth 0 the input cannot shrink
    // below its longest word, so a long typed name would push the
    // input itself past the field border on a narrow phone. With it
    // the text scrolls inside the input instead.
    minWidth: 0,
    minHeight: theme.auth.fieldHeight,
  },
  inputFocused: {
    borderColor: theme.colors.borderFocused,
  },
  inputInvalid: {
    borderColor: theme.colors.danger.border,
  },
});
