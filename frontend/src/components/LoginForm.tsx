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
import LiquidButton from './LiquidButton';
import { checkLogin } from '../utils/auth';
import AuthLogo from './AuthLogo';
import AuthGlassPanel from './AuthGlassPanel';
import AuthSpinner from './AuthSpinner';
import EmailField from './EmailField';
import LoginBackground from './LoginBackground';
import PasswordField from './PasswordField';

// The sign-in panel borrows the supplied Vitra component's translucent
// glass treatment, adapted to the warm SafeSafar palette and the existing
// Expo form. Fields remain solid for legibility. Auth validation, routes,
// disabled behavior and error copy are unchanged.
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
            <AuthGlassPanel testID="login-card">
              <Text style={styles.heading}>LOG IN</Text>
              <Text style={styles.body}>
                The login list could not be loaded. Close the app and try
                again.
              </Text>
            </AuthGlassPanel>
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
            <AuthGlassPanel testID="login-card">
              <View style={styles.spinner}>
                <AuthSpinner />
              </View>
            </AuthGlassPanel>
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
            <AuthGlassPanel testID="login-card">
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

              <LiquidButton
                testID="login-button"
                label="Log in"
                accessibilityLabel="Log in"
                onPress={submit}
                variant="dark"
                size="lg"
                backgroundColor="rgba(255, 255, 255, 0.075)"
                textColor="#F6F5F2"
                activeTextColor="#171717"
                borderColor="rgba(255, 255, 255, 0.42)"
                focusColor="#F6F5F2"
                fillColor="#F6F5F2"
                style={styles.liquidButton}
              />
            </AuthGlassPanel>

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
    lineHeight: 24,
    color: theme.colors.textInverse,
    textAlign: 'center',
    marginTop: theme.spacing.space050,
    marginBottom: theme.spacing.space300,
  },
  // The error line lines up with the fields: 80% of the card width,
  // centred, so its left edge meets the fields' left edge.
  error: {
    ...theme.typography.secondary,
    color: '#FFD0C8',
    width: theme.auth.fieldWidth,
    alignSelf: 'center',
    marginTop: theme.spacing.space100,
  },
  forgot: {
    width: theme.auth.fieldWidth,
    alignSelf: 'center',
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    marginTop: -theme.spacing.space050,
    marginBottom: theme.spacing.space100,
  },
  link: {
    ...theme.typography.body,
    color: '#F0A58F',
    textAlign: 'center',
  },
  liquidButton: {
    width: theme.auth.fieldWidth,
    minHeight: 54,
    alignSelf: 'center',
    paddingHorizontal: theme.spacing.space200,
    marginTop: theme.spacing.space100,
  },
  // The account switch stays outside the glass panel, with a comfortable
  // gap and a large touch target.
  belowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.space200,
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
    color: theme.colors.textInverse,
    textAlign: 'center',
  },
});
