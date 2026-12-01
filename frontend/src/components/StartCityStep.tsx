import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import type { StartCity } from '../types/trip-setup';
import CityDropdown from './CityDropdown';

// Setup step 1: the start city. The question itself lives in the
// wizard's ink band, so this step is only the control, with a
// visible label above the field per the TextField recipe: the
// field is never labelled by its placeholder alone.
type StartCityStepProps = {
  city: StartCity | null;
  onCityChange: (city: StartCity) => void;
};

export default function StartCityStep({ city, onCityChange }: StartCityStepProps) {
  return (
    <View>
      <Text style={styles.label}>Start city</Text>
      <CityDropdown value={city} onSelect={onCityChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginBottom: theme.spacing.space150,
  },
});
