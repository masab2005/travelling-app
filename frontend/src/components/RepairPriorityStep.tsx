import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { RepairPriority } from '../types/trip-setup';
import { repairPriorityLabel } from '../utils/trip-setup';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

// Setup step 6: "What matters most if something goes wrong?"
// Three big cards, one pick only. The cards carry the label
// only: the user wrote exactly these three, and no description
// was given, so none is invented. A selected card gets a 2px
// brand border and a checkmark at the right, the same selected
// state as the place cards, plus the selected state for
// assistive tech, so selection is never colour alone.
type RepairPriorityStepProps = {
  priority: RepairPriority | null;
  onPriorityChange: (priority: RepairPriority) => void;
};

const REPAIR_PRIORITY_OPTIONS: readonly RepairPriority[] = [
  'cheap',
  'interests',
  'close',
];

export default function RepairPriorityStep({
  priority,
  onPriorityChange,
}: RepairPriorityStepProps) {
  const selectPriority = useCallback(
    (id: RepairPriority) => {
      onPriorityChange(id);
    },
    [onPriorityChange],
  );

  return (
    <View>
      <Text style={styles.subline}>
        If a road is blocked, we&apos;ll protect this first.
      </Text>
      <View style={styles.cards}>
        {REPAIR_PRIORITY_OPTIONS.map((option) => {
          const selected = priority === option;
          const label = repairPriorityLabel(option);
          return (
            <Pressable
              key={option}
              testID={`priority-card-${option}`}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => selectPriority(option)}
              style={({ pressed }) => [
                styles.card,
                selected ? styles.cardSelected : null,
                pressed ? styles.cardPressed : null,
              ]}
            >
              {!selected ? <GlassLayer /> : null}
              <Text
                style={[styles.cardLabel, selected ? styles.cardLabelSelected : null]}
              >
                {label}
              </Text>
              {selected ? (
                <View testID={`priority-check-${option}`} style={styles.check}>
                  <Ionicons
                    name="checkmark"
                    size={16}
                    color={theme.colors.brand}
                  />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  subline: {
    ...theme.typography.body,
    color: theme.colors.text,
    marginBottom: theme.spacing.space400,
  },
  cards: {
    gap: theme.spacing.space150,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.space150,
    minHeight: 72,
    paddingHorizontal: theme.spacing.space200,
    paddingVertical: theme.spacing.space200,
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  // The picked card takes the solid brand fill, the same treatment as
  // a picked interest chip, so "picked" looks the same in the flow.
  cardSelected: {
    backgroundColor: theme.colors.backgroundBrandBold,
    shadowOpacity: 0,
    elevation: 0,
  },
  cardPressed: {
    transform: [{ scale: theme.motion.pressScale }],
  },
  cardLabel: {
    ...theme.typography.heading,
    color: theme.colors.text,
    flex: 1,
  },
  cardLabelSelected: {
    color: theme.colors.textOnBrand,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
