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
import { checkLogin } from '../utils/auth';
import AuthLogo from './AuthLogo';
import AuthSpinner from './AuthSpinner';
import EmailField from './EmailField';
import LoginBackground from './LoginBackground';
import PasswordField from './PasswordField';

// The login screen, restyled to the reference card the user shared:
// the blue PinPeak mark in a white rounded tile over the darkened
// Hunza photo, the form in one large rounded white card, and the pill
// button straddling the card's bottom edge, half in and half out, as
// in the reference. The fields are 80% of the card width, centred.
// The heading is caps with letter spacing, as in the reference; that
// is a deliberate deviation from DESIGN.md's sentence-case rule. The
// button stays brand blue, never the reference amber: amber is our
// warning colour, and an amber primary button would read as an alert.
// The all-white logo is no longer used here. Behaviour and copy are
// unchanged: same validation, same error line, same 900ms spinner on
// success. No em dashes, no quotes.
const ERROR_MESSAGE = 'Email or password is wrong. Try again.';
const SPINNER_DELAY = 900;

type LoginFormProps = {
  onLoggedIn: (userId: string) => void;
  onCreateAccount: () => void;
};

export default function LoginForm({
  onLoggedIn,
  onCreateAccount,
}: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginFailed, setLoginFailed] = useState(false);
  const [checking, setChecking] = useState(false);
  // The account list comes from the shared store at the root: the
  // signup screen adds to this same list, so a new account can log in
  // during the same session. A corrupt bundled file still lands on
  // the designed error view below instead of a crash.
  const { accounts } = useAuth();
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
    if (!accounts.ok || checking) {
      return;
    }
    const result = checkLogin(email, password, accounts.users);
    if (!result.ok) {
      setLoginFailed(true);
      return;
    }
    setLoginFailed(false);
    setChecking(true);
    timerRef.current = setTimeout(() => {
      onLoggedIn(result.user.id);
    }, SPINNER_DELAY);
  };

  // Reset needs a backend, so this link does nothing for now. The
  // reset flow is a later task; the link stays visible so the screen
  // already reads the way it will when the flow exists.
  const onForgotPassword = () => {};

  const onEmailChange = (value: string) => {
    setEmail(value);
    setLoginFailed(false);
  };

  const onPasswordChange = (value: string) => {
    setPassword(value);
    setLoginFailed(false);
  };

  if (!accounts.ok) {
    return (
      <LoginBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.centered}>
            <AuthLogo testID="login-logo" />
            <View testID="login-card" style={styles.card}>
              <Text style={styles.heading}>LOG IN</Text>
              <Text style={styles.body}>
                The login list could not be loaded. Close the app and try
                again.
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </LoginBackground>
    );
  }

  if (checking) {
    return (
      <LoginBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.centered}>
            <AuthLogo testID="login-logo" />
            <View testID="login-card" style={styles.card}>
              <View style={styles.spinner}>
                <AuthSpinner />
              </View>
            </View>
          </View>
        </SafeAreaView>
      </LoginBackground>
    );
  }

  return (
    <LoginBackground>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboard}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <AuthLogo testID="login-logo" />
            <View testID="login-card" style={styles.card}>
              <Text style={styles.heading}>LOG IN</Text>

              <EmailField
                value={email}
                onChangeText={onEmailChange}
                invalid={loginFailed}
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
              <PasswordField
                value={password}
                onChangeText={onPasswordChange}
                invalid={loginFailed}
                inputRef={passwordRef}
                onSubmitEditing={submit}
              />

              {loginFailed ? (
                <Text
                  testID="login-error"
                  accessibilityLiveRegion="polite"
                  style={styles.error}
                >
                  {ERROR_MESSAGE}
                </Text>
              ) : null}

              <Pressable
                testID="forgot-password"
                accessibilityRole="button"
                onPress={onForgotPassword}
                style={styles.forgot}
              >
                <Text style={styles.link}>Forgot password</Text>
              </Pressable>
            </View>

            {/* The button straddles the card's bottom edge, half in
            and half out, as in the reference. It sits outside the
            card with a negative top margin of half its height, so no
            rounded corner can clip it, and the overlap stays exactly
            28pt whatever the card's height is: the error line only
            grows the card, it never moves the button. */}
            <Pressable
              testID="login-button"
              accessibilityRole="button"
              onPress={submit}
              style={styles.button}
            >
              <Text style={styles.buttonText}>Log in</Text>
            </Pressable>

            <View style={styles.belowCard}>
              <Text style={styles.belowCardText}>New here? </Text>
              <Pressable
                testID="create-account-link"
                accessibilityRole="button"
                onPress={onCreateAccount}
              >
                <Text style={styles.belowCardLink}>Create account</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LoginBackground>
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
  // The error line lines up with the fields: 80% of the card width,
  // centred, so its left edge meets the fields' left edge.
  error: {
    ...theme.typography.secondary,
    color: theme.colors.danger.text,
    width: theme.auth.fieldWidth,
    alignSelf: 'center',
    marginTop: theme.spacing.space100,
  },
  // The link stays inside the card, right-aligned below the password
  // field. It is as wide as the fields and centred, so its right edge
  // meets the fields' right edge; its bottom margin keeps it clear of
  // the overlapping button.
  forgot: {
    width: theme.auth.fieldWidth,
    alignSelf: 'center',
    alignItems: 'flex-end',
    minHeight: 48,
    justifyContent: 'center',
    marginBottom: theme.spacing.space300,
  },
  link: {
    ...theme.typography.body,
    color: theme.colors.link,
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
