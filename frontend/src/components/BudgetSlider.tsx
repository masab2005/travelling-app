import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import {
  BUDGET_MAX_PKR,
  BUDGET_MIN_PKR,
  BUDGET_STEP_PKR,
} from '../types/trip-setup';

// A total-budget slider, built by hand: no slider package is in
// the app, and the app rules need a human yes before any new
// package. The whole 48-tall row is the hit area (the minimum
// touch target), so a tap anywhere on the track sets the value
// and a drag moves it; the thumb itself is a smaller visual
// circle. The track width comes from onLayout, because the
// slider stretches to the screen: until layout has run, a touch
// cannot set a value, so nothing divides by an unmeasured
// width. It is also an adjustable control for assistive tech:
// increment and decrement move it one step.
type BudgetSliderProps = {
  value: number;
  onValueChange: (value: number) => void;
};

export default function BudgetSlider({
  value,
  onValueChange,
}: BudgetSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);

  const valueFromLocationX = useCallback(
    (locationX: number): number => {
      if (trackWidth <= 0) {
        return value;
      }
      const ratio = Math.min(1, Math.max(0, locationX / trackWidth));
      const stepped = Math.round(
        (ratio * (BUDGET_MAX_PKR - BUDGET_MIN_PKR)) / BUDGET_STEP_PKR,
      );
      return BUDGET_MIN_PKR + stepped * BUDGET_STEP_PKR;
    },
    [trackWidth, value],
  );

  const handleMove = useCallback(
    (locationX: number) => {
      onValueChange(valueFromLocationX(locationX));
    },
    [onValueChange, valueFromLocationX],
  );

  const handleAccessibilityAction = useCallback(
    (actionName: string) => {
      if (actionName === 'increment') {
        onValueChange(Math.min(BUDGET_MAX_PKR, value + BUDGET_STEP_PKR));
      } else if (actionName === 'decrement') {
        onValueChange(Math.max(BUDGET_MIN_PKR, value - BUDGET_STEP_PKR));
      }
    },
    [onValueChange, value],
  );

  const ratio = (value - BUDGET_MIN_PKR) / (BUDGET_MAX_PKR - BUDGET_MIN_PKR);
  const fillWidth = ratio * trackWidth;
  // The thumb is absolutely positioned, so it needs an explicit
  // top: absolute children ignore the container's centering.
  const thumbTop =
    (theme.wizard.budgetSliderHitHeight -
      theme.wizard.budgetSliderThumbSize) /
    2;
  const thumbLeft =
    fillWidth - theme.wizard.budgetSliderThumbSize / 2;

  return (
    <View
      testID="budget-slider"
      accessibilityRole="adjustable"
      accessibilityLabel="Total budget"
      accessibilityValue={{
        min: BUDGET_MIN_PKR,
        max: BUDGET_MAX_PKR,
        now: value,
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        handleAccessibilityAction(event.nativeEvent.actionName)
      }
      onStartShouldSetResponder={() => true}
      onResponderGrant={(event) =>
        handleMove(event.nativeEvent.locationX)
      }
      onResponderMove={(event) =>
        handleMove(event.nativeEvent.locationX)
      }
      onLayout={(event) =>
        setTrackWidth(event.nativeEvent.layout.width)
      }
      style={styles.slider}
    >
      <View style={styles.track}>
        <View style={[styles.fill, { width: fillWidth }]} />
      </View>
      <View style={[styles.thumb, { left: thumbLeft, top: thumbTop }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  slider: {
    minHeight: theme.wizard.budgetSliderHitHeight,
    justifyContent: 'center',
  },
  track: {
    height: theme.wizard.budgetSliderTrackHeight,
    backgroundColor: theme.colors.surfaceSunken,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: theme.wizard.budgetSliderTrackHeight,
    backgroundColor: theme.colors.brand,
  },
  thumb: {
    position: 'absolute',
    width: theme.wizard.budgetSliderThumbSize,
    height: theme.wizard.budgetSliderThumbSize,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.brand,
  },
});
