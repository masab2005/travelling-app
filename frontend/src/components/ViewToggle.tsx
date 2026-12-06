// The Timeline / Map switch on the plan screen. Two options in
// one muted pill: the selected one is solid brand with white
// text, the other is quiet grey. Solid means selected, a pale
// tint would read as disabled, per the Airy revamp.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

export type PlanView = 'timeline' | 'map';

type ViewToggleProps = {
  view: PlanView;
  onChange: (view: PlanView) => void;
};

const OPTIONS: readonly {
  view: PlanView;
  label: string;
  icon: 'list-outline' | 'map-outline';
  testID: string;
}[] = [
  { view: 'timeline', label: 'Timeline', icon: 'list-outline', testID: 'view-toggle-timeline' },
  { view: 'map', label: 'Map', icon: 'map-outline', testID: 'view-toggle-map' },
];

export default function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <View style={styles.toggle} accessibilityRole="tablist">
      {OPTIONS.map((option) => {
        const selected = view === option.view;
        return (
          <Pressable
            key={option.view}
            testID={option.testID}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.view)}
            style={({ pressed }) => [
              styles.option,
              selected ? styles.optionSelected : null,
              pressed && !selected ? styles.optionPressed : null,
            ]}
          >
            <Ionicons
              name={option.icon}
              size={18}
              color={selected ? theme.colors.textInverse : theme.colors.textSubtle}
            />
            <Text
              style={[styles.label, selected ? styles.labelSelected : null]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    backgroundColor: theme.colors.muted,
    borderRadius: theme.radius.full,
    padding: theme.spacing.space050,
    gap: theme.spacing.space050,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: theme.radius.full,
    gap: theme.spacing.space050,
  },
  optionSelected: {
    backgroundColor: theme.colors.backgroundBrandBold,
    shadowColor: theme.elevation.brand.color,
    shadowOpacity: theme.elevation.brand.opacity,
    shadowRadius: theme.elevation.brand.radius,
    shadowOffset: { width: 0, height: theme.elevation.brand.offsetY },
    elevation: theme.elevation.brand.elevation,
  },
  optionPressed: {
    transform: [{ scale: theme.motion.pressScale }],
  },
  label: {
    ...theme.typography.buttonLabel,
    color: theme.colors.textSubtle,
  },
  labelSelected: {
    color: theme.colors.textOnBrand,
  },
});
