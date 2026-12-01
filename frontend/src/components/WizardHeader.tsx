import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { theme } from '../theme';

// The step header for one wizard question: a round back button, the
// step counter, the question, and a progress bar. It sits on the
// canvas, not on a dark panel: the question is the loudest text on
// the screen, and the bar is the only colour, so the header reads
// calm and current instead of heavy.
//
// The bar is one track with a brand fill that grows by scale, not by
// width, so the layout never reflows while it animates. The
// accessible value carries the same numbers as the visible counter.
type WizardHeaderProps = {
  step: number;
  totalSteps: number;
  question: string;
  onBack: () => void;
};

export default function WizardHeader({
  step,
  totalSteps,
  question,
  onBack,
}: WizardHeaderProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(step / totalSteps);

  useEffect(() => {
    progress.value = withTiming(step / totalSteps, {
      duration: reduceMotion ? 0 : theme.motion.duration.long,
    });
  }, [step, totalSteps, progress, reduceMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  return (
    <View testID="wizard-band" style={styles.header}>
      <View style={styles.topRow}>
        <Pressable
          testID="wizard-back-button"
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed ? styles.backButtonPressed : null,
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={theme.colors.text} />
        </Pressable>
        <Text testID="wizard-step-label" style={styles.stepLabel}>
          Step {step} of {totalSteps}
        </Text>
      </View>

      <Text testID="step-heading" style={styles.question}>
        {question}
      </Text>

      <View
        testID="wizard-progress-track"
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel="Setup progress"
        accessibilityValue={{
          min: 1,
          max: totalSteps,
          now: step,
          text: `Step ${step} of ${totalSteps}`,
        }}
      >
        <Animated.View
          testID="wizard-progress-fill"
          style={[styles.fill, fillStyle]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: theme.home.screenMargin,
    paddingTop: theme.spacing.space100,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.elevation.control.color,
    shadowOpacity: theme.elevation.control.opacity,
    shadowRadius: theme.elevation.control.radius,
    shadowOffset: { width: 0, height: theme.elevation.control.offsetY },
    elevation: theme.elevation.control.elevation,
  },
  backButtonPressed: {
    transform: [{ scale: theme.motion.pressScale }],
  },
  stepLabel: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  question: {
    ...theme.typography.question,
    color: theme.colors.text,
    marginTop: theme.spacing.space300,
    marginBottom: theme.spacing.space200,
  },
  track: {
    height: theme.wizard.progressTrackHeight,
    backgroundColor: theme.colors.border,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
    marginBottom: theme.spacing.space200,
  },
  fill: {
    height: '100%',
    width: '100%',
    backgroundColor: theme.colors.brand,
    borderRadius: theme.radius.full,
    transformOrigin: 'left',
  },
});
