import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { START_CITIES } from '../types/trip-setup';
import type { StartCity } from '../types/trip-setup';
import BottomSheet from './BottomSheet';

// The start-city field for setup step 1: a filled field that shows
// the pick and opens a bottom sheet with the 10 cities. The list
// appears over the page, not inside it, so opening it never pushes
// the rest of the form down, which is what the old inline dropdown
// did and what made it feel dated.
//
// The field keeps its accessible name and its expanded state, and
// the rows keep their testIDs, so behaviour for assistive tech and
// for the tests is unchanged.
type CityDropdownProps = {
  value: StartCity | null;
  onSelect: (city: StartCity) => void;
};

export default function CityDropdown({ value, onSelect }: CityDropdownProps) {
  const [open, setOpen] = useState(false);

  const handleSelect = useCallback(
    (city: StartCity) => {
      onSelect(city);
      setOpen(false);
    },
    [onSelect],
  );

  const renderCity = useCallback(
    ({ item }: { item: StartCity }) => {
      const selected = item === value;
      return (
        <Pressable
          testID={`city-option-${item.toLowerCase()}`}
          accessibilityRole="button"
          accessibilityLabel={item}
          accessibilityState={{ selected }}
          onPress={() => handleSelect(item)}
          style={({ pressed }) => [
            styles.option,
            pressed ? styles.optionPressed : null,
          ]}
        >
          <Text style={styles.optionText}>{item}</Text>
          {selected ? (
            <View style={styles.check}>
              <Ionicons
                name="checkmark"
                size={16}
                color={theme.colors.textOnBrand}
              />
            </View>
          ) : null}
        </Pressable>
      );
    },
    [handleSelect, value],
  );

  return (
    <View>
      <Pressable
        testID="city-dropdown-field"
        accessibilityRole="button"
        accessibilityLabel="Start city"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.field,
          pressed ? styles.fieldPressed : null,
        ]}
      >
        <Text
          testID="city-dropdown-value"
          style={value === null ? styles.placeholder : styles.fieldText}
        >
          {value ?? 'Choose your city'}
        </Text>
        <Ionicons
          name="chevron-down"
          size={20}
          color={theme.colors.textMuted}
        />
      </Pressable>

      <BottomSheet
        visible={open}
        title="Start city"
        onClose={() => setOpen(false)}
        testID="city-options"
      >
        <FlatList
          data={START_CITIES}
          keyExtractor={(city) => city}
          renderItem={renderCity}
          style={styles.list}
          contentContainerStyle={styles.listContent}
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  // A filled field, not an outlined one: a warm grey well with no
  // border, which is the current pattern and the reason it reads as
  // an input rather than a button.
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: theme.wizard.dropdownFieldHeight,
    paddingHorizontal: theme.spacing.space200,
    backgroundColor: theme.colors.field,
    borderRadius: theme.radius.control,
  },
  fieldPressed: {
    backgroundColor: theme.colors.surfaceSunken,
  },
  fieldText: {
    ...theme.typography.body,
    fontWeight: '500',
    color: theme.colors.text,
  },
  placeholder: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
  },
  list: {
    maxHeight: theme.wizard.dropdownListMaxHeight,
  },
  listContent: {
    paddingHorizontal: theme.spacing.space150,
    paddingBottom: theme.spacing.space200,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: theme.wizard.dropdownOptionHeight,
    paddingHorizontal: theme.spacing.space150,
    borderRadius: theme.radius.control,
  },
  optionPressed: {
    backgroundColor: theme.colors.field,
  },
  optionText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.backgroundBrandBold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
