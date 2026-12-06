import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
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
import type { SignupErrors } from '../utils/auth';
import { validateSignup } from '../utils/auth';
import AuthLogo from './AuthLogo';
import AuthGlassPanel from './AuthGlassPanel';
import EmailField from './EmailField';
import NameField from './NameField';
import PasswordField from './PasswordField';
import SignupBackground from './SignupBackground';

// A new account is added to the shared account store and signed in as
// before. Its confirmation is a short, card-free brand transition: the
// same logo enlarges into the center, then fades away as Home opens. Motion
// respects the OS reduced-motion preference.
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
  const [createdUserId, setCreatedUserId] = useState<string | null>(null);
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.62));
  const [haloOpacity] = useState(() => new Animated.Value(0));
  const [haloScale] = useState(() => new Animated.Value(0.72));
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const onSignedUpRef = useRef(onSignedUp);

  useEffect(() => {
    onSignedUpRef.current = onSignedUp;
  }, [onSignedUp]);

  useEffect(() => {
    if (!creating || createdUserId === null) return;
    let cancelled = false;
    let animation: Animated.CompositeAnimation | null = null;

    const startTransition = (reducedMotion: boolean) => {
      if (cancelled) return;
      if (reducedMotion) {
        logoOpacity.setValue(1);
        logoScale.setValue(1);
        haloOpacity.setValue(0.55);
        haloScale.setValue(1);
        animation = Animated.sequence([
          Animated.delay(120),
          Animated.parallel([
            Animated.timing(logoOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
            Animated.timing(logoScale, { toValue: 1.24, duration: 180, useNativeDriver: true }),
            Animated.timing(haloOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
          ]),
        ]);
      } else {
        animation = Animated.sequence([
          Animated.parallel([
            Animated.timing(logoOpacity, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(logoScale, { toValue: 1.28, duration: 690, easing: Easing.out(Easing.back(1.15)), useNativeDriver: true }),
            Animated.timing(haloOpacity, { toValue: 0.65, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(haloScale, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          ]),
          Animated.delay(170),
          Animated.parallel([
            Animated.timing(logoOpacity, { toValue: 0, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.timing(logoScale, { toValue: 1.62, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.timing(haloOpacity, { toValue: 0, duration: 240, useNativeDriver: true }),
          ]),
        ]);
      }

      animation.start(({ finished }) => {
        if (finished && !cancelled) onSignedUpRef.current(createdUserId);
      });
    };

    AccessibilityInfo.isReduceMotionEnabled()
      .then(startTransition)
      .catch(() => startTransition(false));

    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [creating, createdUserId, haloOpacity, haloScale, logoOpacity, logoScale]);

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
    const user = addAccount(name, email, password);
    setCreatedUserId(user.id);
    setCreating(true);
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
            <AuthGlassPanel testID="signup-card">
              <Text style={styles.heading}>CREATE ACCOUNT</Text>
              <Text style={styles.body}>
                The account list could not be loaded. Close the app and try
                again.
              </Text>
            </AuthGlassPanel>
          </View>
        </SafeAreaView>
      </SignupBackground>
    );
  }

  if (creating) {
    return (
      <SignupBackground>
        <SafeAreaView style={styles.container}>
          <View testID="signup-success-transition" style={styles.successScene}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.successHalo,
                { opacity: haloOpacity, transform: [{ scale: haloScale }] },
              ]}
            />
            <Animated.Image
              testID="signup-logo"
              source={require('../../assets/images/logo-mark.png')}
              style={[
                styles.successLogo,
                { opacity: logoOpacity, transform: [{ scale: logoScale }] },
              ]}
              accessibilityRole="image"
              accessibilityLabel="SafeSafar logo. Account created; opening Home."
            />
            <Text accessibilityLiveRegion="polite" style={styles.successCaption}>
              Account created · Taking you home
            </Text>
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
            <AuthGlassPanel testID="signup-card">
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
              <LiquidButton
                testID="create-account-button"
                label="Create account"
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
  successScene: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.space200,
  },
  successHalo: {
    position: 'absolute',
    width: 174,
    height: 174,
    borderRadius: 87,
    borderWidth: 1.5,
    borderColor: theme.colors.brand,
    shadowColor: theme.colors.brand,
    shadowOpacity: 0.28,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  successLogo: { width: 112, height: 112 },
  successCaption: {
    ...theme.typography.label,
    color: theme.colors.textInverse,
    marginTop: theme.spacing.space400,
    textAlign: 'center',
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
  // Each error line lines up with its field: 80% of the card width,
  // centred, so its left edge meets the fields' left edge.
  error: {
    ...theme.typography.secondary,
    color: '#FFD0C8',
    width: theme.auth.fieldWidth,
    alignSelf: 'center',
    marginTop: theme.spacing.space100,
    marginBottom: theme.spacing.space200,
  },
  liquidButton: {
    width: theme.auth.fieldWidth,
    minHeight: 54,
    alignSelf: 'center',
    paddingHorizontal: theme.spacing.space200,
    marginTop: theme.spacing.space100,
  },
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
