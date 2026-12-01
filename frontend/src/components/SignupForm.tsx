import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../store/AuthContext';
import { theme } from '../theme';
import type { SignupErrors } from '../utils/auth';
import { validateSignup } from '../utils/auth';
import AuthLogo from './AuthLogo';
import AuthSpinner from './AuthSpinner';
import EmailField from './EmailField';
import NameField from './NameField';
import PasswordField from './PasswordField';
import SignupBackground from './SignupBackground';

// The signup screen, restyled to the reference card the user shared:
// the blue PinPeak mark in a white rounded tile over the darkened
// Saif-ul-Malook photo, the form in one large rounded white card, and
// the pill button straddling the card's bottom edge, half in and half
// out, as in the reference. The fields are 80% of the card width,
// centred. The heading is caps with letter spacing, as in the
// reference; that is a deliberate deviation from DESIGN.md's
// sentence-case rule. The button stays brand blue, never the
// reference amber: amber is our warning colour, and an amber primary
// button would read as an alert. The all-white logo is no longer used
// here. Behaviour and copy are unchanged: a new account is added to
// the shared list and can log in during the same session; it lives in
// memory only, since there is no backend yet. No em dashes, no quotes.
const SPINNER_DELAY = 900;

type SignupFormProps = {
  onSignedUp: (userId: string) => void;
  onBackToLogin: () => void;
};

export default function SignupForm({
  onSignedUp,
  onBackToLogin,
}: SignupFormProps) {
  const { accounts, addAccount } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<SignupErrors>({});
  const [creating, setCreating] = useState(false);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const submit = () => {
    if (!accounts.ok || creating) {
      return;
    }
    const result = validateSignup(name, email, password, accounts.users);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setCreating(true);
    const user = addAccount(name, email, password);
    timerRef.current = setTimeout(() => {
      onSignedUp(user.id);
    }, SPINNER_DELAY);
  };

  // Editing a field clears that field's error, so a fixed field never
  // keeps showing its old message.
  const onNameChange = (value: string) => {
    setName(value);
    setErrors((current) => ({ ...current, name: undefined }));
  };

  const onEmailChange = (value: string) => {
    setEmail(value);
    setErrors((current) => ({ ...current, email: undefined }));
  };

  const onPasswordChange = (value: string) => {
    setPassword(value);
    setErrors((current) => ({ ...current, password: undefined }));
  };

  if (!accounts.ok) {
    return (
      <SignupBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.centered}>
            <AuthLogo testID="signup-logo" />
            <View testID="signup-card" style={styles.card}>
              <Text style={styles.heading}>CREATE ACCOUNT</Text>
              <Text style={styles.body}>
                The account list could not be loaded. Close the app and try
                again.
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </SignupBackground>
    );
  }

  if (creating) {
    return (
      <SignupBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.centered}>
            <AuthLogo testID="signup-logo" />
            <View testID="signup-card" style={styles.card}>
              <View style={styles.spinner}>
                <AuthSpinner />
              </View>
            </View>
          </View>
        </SafeAreaView>
      </SignupBackground>
    );
  }

  return (
    <SignupBackground>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboard}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <AuthLogo testID="signup-logo" />
            <View testID="signup-card" style={styles.card}>
              <Text style={styles.heading}>CREATE ACCOUNT</Text>

              <NameField
                value={name}
                onChangeText={onNameChange}
                invalid={errors.name !== undefined}
                onSubmitEditing={() => emailRef.current?.focus()}
              />
              {errors.name !== undefined ? (
                <Text
                  testID="name-error"
                  accessibilityLiveRegion="polite"
                  style={styles.error}
                >
                  {errors.name}
                </Text>
              ) : null}

              <EmailField
                value={email}
                onChangeText={onEmailChange}
                invalid={errors.email !== undefined}
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
              {errors.email !== undefined ? (
                <Text
                  testID="email-error"
                  accessibilityLiveRegion="polite"
                  style={styles.error}
                >
                  {errors.email}
                </Text>
              ) : null}

              <PasswordField
                value={password}
                onChangeText={onPasswordChange}
                invalid={errors.password !== undefined}
                inputRef={passwordRef}
                onSubmitEditing={submit}
              />
              {errors.password !== undefined ? (
                <Text
                  testID="password-error"
                  accessibilityLiveRegion="polite"
                  style={styles.error}
                >
                  {errors.password}
                </Text>
              ) : null}
            </View>

            {/* The button straddles the card's bottom edge, half in
            and half out, as in the reference. It sits outside the
            card with a negative top margin of half its height, so no
            rounded corner can clip it, and the overlap stays exactly
            28pt whatever the card's height is: an error line only
            grows the card, it never moves the button. */}
            <Pressable
              testID="create-account-button"
              accessibilityRole="button"
              onPress={submit}
              style={styles.button}
            >
              <Text style={styles.buttonText}>Create account</Text>
            </Pressable>

            <View style={styles.belowCard}>
              <Text style={styles.belowCardText}>
                Already have an account?{' '}
              </Text>
              <Pressable
                testID="back-to-login-link"
                accessibilityRole="button"
                onPress={onBackToLogin}
              >
                <Text style={styles.belowCardLink}>Log in</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SignupBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.space200,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.space200,
  },
  // The reference card: very large radius and roomy padding. The
  // radius is the reference value, not a DESIGN.md token; the card
  // stays solid white, never frosted glass, so every field stays
  // readable at a glance on a busy photo.
  card: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.surface,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
    padding: theme.auth.cardPadding,
  },
  spinner: {
    alignItems: 'center',
    paddingVertical: theme.spacing.space200,
  },
  // Small bold letter-spaced caps, as in the reference. Deliberate
  // deviation from DESIGN.md's sentence-case rule.
  heading: {
    fontSize: theme.auth.headingFontSize,
    fontWeight: '700',
    letterSpacing: theme.auth.headingLetterSpacing,
    lineHeight: theme.typography.secondary.lineHeight,
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: theme.spacing.space100,
    marginBottom: theme.spacing.space300,
  },
  // Each error line lines up with its field: 80% of the card width,
  // centred, so its left edge meets the fields' left edge.
  error: {
    ...theme.typography.secondary,
    color: theme.colors.danger.text,
    width: theme.auth.fieldWidth,
    alignSelf: 'center',
    marginTop: theme.spacing.space100,
    marginBottom: theme.spacing.space200,
  },
  // Pill button in brand blue, 60% of the card width, as in the
  // reference. Brand blue, never the reference amber: amber is the
  // warning role in DESIGN.md. The negative top margin pulls it up
  // over the card's bottom edge by half its height, so it straddles
  // the edge: 28pt in the card, 28pt out on the photo.
  button: {
    backgroundColor: theme.colors.backgroundBrandBold,
    borderRadius: theme.radius.full,
    width: theme.auth.buttonWidth,
    minHeight: theme.auth.buttonHeight,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.space150,
    marginTop: -theme.auth.buttonOverlap,
  },
  buttonText: {
    ...theme.typography.buttonLabel,
    color: theme.colors.textInverse,
  },
  // The link below the card, white on the photo, as in the reference.
  // The top margin clears the button's lower half, then leaves a
  // 24pt gap; see theme.auth.belowCardMarginTop.
  belowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.auth.belowCardMarginTop,
    minHeight: 48,
  },
  belowCardText: {
    ...theme.typography.body,
    color: theme.colors.textInverse,
  },
  belowCardLink: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.textInverse,
  },
  body: {
    ...theme.typography.body,
    color: theme.colors.text,
    textAlign: 'center',
  },
});
