import { useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../theme';
import FieldIcon from './FieldIcon';

// The password field, in the reference card's shape: a tall box with
// a leading icon, the field name as the placeholder, and the Show/Hide
// toggle at the right. The box is 80% of the card width, centred, as
// in the reference; it is not edge to edge. There is no visible label
// above the field, as in the reference; that is a deliberate deviation
// from DESIGN.md's label rule, and the field keeps its accessible name
// through accessibilityLabel instead. The toggle is plain text, not a
// drawn eye: a word is clearer than a shape here. Owns its own focus
// ring and visibility state. The input carries minWidth 0 so it can
// shrink below the width of its own text: Yoga gives a flex item an
// automatic minimum size equal to its longest word, so without it the
// input never gets narrower than "Password" and on a narrow phone the
// toggle, which cannot shrink, is pushed out past the field border.
type PasswordFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  invalid: boolean;
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
  onSubmitEditing: () => void;
};

export default function PasswordField({
  value,
  onChangeText,
  invalid,
  inputRef,
  onSubmitEditing,
}: PasswordFieldProps) {
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <View
      style={[
        styles.box,
        focused && styles.inputFocused,
        invalid && styles.inputInvalid,
      ]}
    >
      <FieldIcon name="lock-closed" testID="password-field-icon" />
      <TextInput
        ref={inputRef}
        testID="password-field"
        accessibilityLabel="Password"
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        secureTextEntry={!shown}
        textContentType="password"
        autoComplete="password"
        returnKeyType="go"
        onSubmitEditing={onSubmitEditing}
        placeholder="Password"
        placeholderTextColor="rgba(246, 245, 242, 0.68)"
      />
      <Pressable
        testID="password-toggle"
        accessibilityLabel={shown ? 'Hide password' : 'Show password'}
        accessibilityRole="button"
        onPress={() => setShown((current) => !current)}
        style={styles.toggle}
      >
        <Text style={styles.toggleText}>{shown ? 'Hide' : 'Show'}</Text>
      </Pressable>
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
    backgroundColor: 'rgba(10, 12, 16, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: theme.radius.control,
    minHeight: theme.auth.fieldHeight,
    paddingHorizontal: theme.spacing.space150,
    marginBottom: theme.spacing.space200,
  },
  input: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
    flex: 1,
    // See the file comment: without minWidth 0 the input cannot
    // shrink below its longest word, and the toggle is pushed out of
    // the field on a narrow phone. With it the typed text scrolls
    // inside the input instead, as a single-line input should.
    minWidth: 0,
    minHeight: theme.auth.fieldHeight,
  },
  inputFocused: {
    borderColor: theme.colors.borderFocused,
  },
  inputInvalid: {
    borderColor: theme.colors.danger.border,
  },
  toggle: {
    // The toggle never compresses: it keeps its 48pt touch target
    // and the input absorbs all shrinking, so the toggle always stays
    // inside the field.
    flexShrink: 0,
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    ...theme.typography.body,
    color: '#F0A58F',
  },
});
