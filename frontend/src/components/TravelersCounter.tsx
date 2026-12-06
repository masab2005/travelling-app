import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { TRAVELERS_MAX, TRAVELERS_MIN } from '../types/trip-setup';

// The traveller counter for setup step 5: minus and plus buttons
// around the current number. The buttons are 48 square, the
// minimum touch target, and the one that would go past the bound
// is disabled (1 to 10 travellers). The count is a word as well
// as a number for assistive tech: "1 traveler", "2 travelers".
type TravelersCounterProps = {
  travelers: number;
  onTravelersChange: (travelers: number) => void;
};

export default function TravelersCounter({
  travelers,
  onTravelersChange,
}: TravelersCounterProps) {
  const canDecrease = travelers > TRAVELERS_MIN;
  const canIncrease = travelers < TRAVELERS_MAX;

  return (
    <View testID="travelers-counter" style={styles.counter}>
      <Pressable
        testID="travelers-minus"
        accessibilityRole="button"
        accessibilityLabel="Fewer travelers"
        disabled={!canDecrease}
        accessibilityState={{ disabled: !canDecrease }}
        onPress={() => {
          if (canDecrease) {
            onTravelersChange(travelers - 1);
          }
        }}
        style={({ pressed }) => [
          styles.button,
          !canDecrease ? styles.buttonDisabled : null,
          pressed ? styles.buttonPressed : null,
        ]}
      >
        <Ionicons
          name="remove"
          size={24}
          color={
            canDecrease ? theme.colors.text : theme.colors.textDisabled
          }
        />
      </Pressable>
      <Text
        testID="travelers-count"
        accessibilityLabel={`${travelers} ${
          travelers === 1 ? 'traveler' : 'travelers'
        }`}
        style={styles.count}
      >
        {travelers}
      </Text>
      <Pressable
        testID="travelers-plus"
        accessibilityRole="button"
        accessibilityLabel="More travelers"
        disabled={!canIncrease}
        accessibilityState={{ disabled: !canIncrease }}
        onPress={() => {
          if (canIncrease) {
            onTravelersChange(travelers + 1);
          }
        }}
        style={({ pressed }) => [
          styles.button,
          !canIncrease ? styles.buttonDisabled : null,
          pressed ? styles.buttonPressed : null,
        ]}
      >
        <Ionicons
          name="add"
          size={24}
          color={
            canIncrease ? theme.colors.text : theme.colors.textDisabled
          }
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: theme.spacing.space200,
  },
  button: {
    width: theme.wizard.travelerCounterButtonSize,
    height: theme.wizard.travelerCounterButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.full,
    shadowColor: theme.elevation.control.color,
    shadowOpacity: theme.elevation.control.opacity,
    shadowRadius: theme.elevation.control.radius,
    shadowOffset: { width: 0, height: theme.elevation.control.offsetY },
    elevation: theme.elevation.control.elevation,
  },
  buttonDisabled: {
    backgroundColor: theme.colors.field,
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonPressed: {
    opacity: 0.92,
  },
  count: {
    ...theme.typography.metric,
    minWidth: theme.wizard.travelerCounterButtonSize,
    textAlign: 'center',
    color: theme.colors.text,
  },
});
