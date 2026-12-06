import { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { DESTINATIONS } from '../data/destinations';
import type { Destination } from '../data/destinations';
import type { DestinationId } from '../types/trip-setup';
import { suggestDestinationIds } from '../utils/destinations';
import DestinationCard from './DestinationCard';
import LiquidButton from './LiquidButton';

// Setup step 3: "Where do you want to go?" "Suggest for me" at
// the top, then the 9 destination cards in a 2-column grid. A tap
// toggles a place; several can be picked. "Suggest for me" picks
// the 3 cheapest places (the rule lives in
// src/utils/destinations.ts) and the user can then tap cards to
// change the selection. The heading and the button scroll with the
// grid as the list header, so a short phone never clips the last
// row: the grid is a FlatList, not a ScrollView.
type PlacesStepProps = {
  places: DestinationId[];
  onPlacesChange: (places: DestinationId[]) => void;
};

export default function PlacesStep({
  places,
  onPlacesChange,
}: PlacesStepProps) {
  const togglePlace = useCallback(
    (id: DestinationId) => {
      onPlacesChange(
        places.includes(id)
          ? places.filter((place) => place !== id)
          : [...places, id],
      );
    },
    [places, onPlacesChange],
  );

  const handleSuggest = useCallback(() => {
    onPlacesChange(suggestDestinationIds());
  }, [onPlacesChange]);

  const renderItem = useCallback(
    ({ item }: { item: Destination }) => (
      <DestinationCard
        destination={item}
        selected={places.includes(item.id)}
        onToggle={togglePlace}
      />
    ),
    [places, togglePlace],
  );

  return (
    <FlatList
      data={DESTINATIONS}
      keyExtractor={(destination) => destination.id}
      numColumns={2}
      // The rows only re-render when data or extraData changes:
      // the list data never changes, so the picked places are
      // passed here, or a tapped card would keep its old
      // selected look while the wizard state moved on.
      extraData={places}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <View>
          <LiquidButton
            testID="suggest-for-me"
            accessibilityLabel="Suggest for me"
            label="Suggest for me"
            icon="sparkles-outline"
            onPress={handleSuggest}
            size="default"
            backgroundColor={theme.colors.muted}
            borderColor={theme.colors.muted}
            textColor={theme.colors.brand}
            activeTextColor={theme.colors.brand}
            fillColor={theme.colors.backgroundSelected}
          />
          <Text style={styles.suggestNote}>
            We pick three cheap places you can change.
          </Text>
        </View>
      }
      renderItem={renderItem}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: theme.spacing.space200,
  },
  row: {
    gap: theme.spacing.space150,
    marginBottom: theme.spacing.space150,
  },
  suggestNote: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space100,
    marginBottom: theme.spacing.space200,
  },
});
