import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { Destination } from '../data/destinations';
import type { DestinationId } from '../types/trip-setup';
import { DESTINATION_PHOTOS } from './destinationPhotos';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

// One destination card on setup step 3: a photo on top under the
// standard ink wash, the name and a "From PKR X a day" line under
// it. The cost line is the low end of the mid-band day cost range
// in the dataset, so the user can see why "Suggest for me" picked
// what it picked. Tapping toggles the place: a selected card gets a
// 2px brand border and an ink check disc on the photo, plus the
// selected state for assistive tech, so selection is never colour
// alone. The photo is decorative: the name carries the same
// information. The photos live in destinationPhotos.ts, shared
// with the plan stop cards and the stop detail screen.

type DestinationCardProps = {
  destination: Destination;
  selected: boolean;
  onToggle: (id: DestinationId) => void;
};

export default function DestinationCard({
  destination,
  selected,
  onToggle,
}: DestinationCardProps) {
  return (
    <Pressable
      testID={`destination-card-${destination.id}`}
      accessibilityRole="button"
      accessibilityLabel={destination.name}
      accessibilityState={{ selected }}
      onPress={() => onToggle(destination.id)}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.cardSelected : null,
        pressed ? styles.cardPressed : null,
      ]}
    >
      <GlassLayer />
      <View style={styles.photoWrap}>
        <Image
          testID={`destination-photo-${destination.id}`}
          source={DESTINATION_PHOTOS[destination.id]}
          resizeMode="cover"
          style={styles.photo}
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
        <View
          style={styles.photoWash}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        {selected ? (
          <View
            testID={`destination-check-${destination.id}`}
            style={styles.check}
          >
            <Ionicons
              name="checkmark"
              size={16}
              color={theme.colors.textOnBrand}
            />
          </View>
        ) : null}
      </View>
      <Text style={styles.name}>{destination.name}</Text>
      <Text style={styles.cost}>
        {`From PKR ${destination.dailyCostLowPkr.toLocaleString('en-US')} a day`}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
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
  // Picked is a brand ring plus a brand check disc: the ring reads on
  // a photo, where a tint would not.
  cardSelected: {
    shadowColor: theme.colors.brand,
    shadowOpacity: 0.28,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    borderWidth: 2,
    borderColor: theme.colors.brand,
    elevation: 0,
  },
  cardPressed: {
    transform: [{ scale: theme.motion.pressScale }],
  },
  photoWrap: {
    position: 'relative',
  },
  // The standard photo wash at a lighter strength than a hero: a
  // pick card is a thumbnail, not a headline, so it only needs
  // enough wash to unify nine photos from different sources.
  photoWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.blanket,
    opacity: 0.1,
  },
  photo: {
    width: '100%',
    height: theme.wizard.destinationPhotoHeight,
  },
  check: {
    position: 'absolute',
    top: theme.spacing.space100,
    right: theme.spacing.space100,
    width: 28,
    height: 28,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.backgroundBrandBold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    ...theme.typography.heading,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing.space150,
    paddingTop: theme.spacing.space150,
  },
  cost: {
    // Caption size, not secondary: the line is long ("From PKR
    // 12,750 a day") and the card is only about 160 wide on a
    // narrow phone, so 15pt would wrap and make cards uneven.
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    paddingHorizontal: theme.spacing.space150,
    paddingBottom: theme.spacing.space150,
    marginTop: theme.spacing.space050,
  },
});
