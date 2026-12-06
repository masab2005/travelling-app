import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { SavedTrip } from '../types/trip';
import StatusLozenge from './StatusLozenge';
import { TRIP_PHOTOS } from './tripPhotos';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

// One saved trip on the Home and My trips lists: a tall photo on
// the left, then the places, the dates and the safety lozenge. The
// photo is decorative, so it is hidden from assistive tech: the
// places text carries the same information. The card is a white
// surface on paper with the raised shadow, which is the Ink
// treatment for content cards; the wizard's pick cards stay
// bordered and flat, so a card is only shadowed where it is a list
// item you can act on.
//
// The card takes an optional onPress for when trip detail lands:
// with one it is a Pressable with a pressed state, without one it
// is a plain View, so a card never looks tappable and does nothing.
type TripCardProps = {
  trip: SavedTrip;
  onPress?: () => void;
};

export default function TripCard({ trip, onPress }: TripCardProps) {
  const content = (
    <>
      <View style={styles.photoWrap}>
        <Image
          testID={`trip-photo-${trip.id}`}
          source={TRIP_PHOTOS[trip.photo]}
          resizeMode="cover"
          style={styles.photo}
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardPlaces} numberOfLines={2}>
          {trip.places}
        </Text>
        <Text style={styles.cardDates}>{trip.dates}</Text>
        <View style={styles.footer}>
          <StatusLozenge
            safety={trip.safety}
            testID={`trip-safety-${trip.id}`}
          />
          <Ionicons
            name="chevron-forward"
            size={18}
            color={theme.colors.textMuted}
            accessibilityElementsHidden
          />
        </View>
      </View>
    </>
  );

  if (onPress === undefined) {
    return (
      <View testID={`trip-card-${trip.id}`} style={styles.card}>
        <GlassLayer />
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID={`trip-card-${trip.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${trip.places}, ${trip.dates}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed ? styles.cardPressed : null,
      ]}
    >
      <GlassLayer />
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    padding: theme.spacing.space150,
    marginBottom: theme.spacing.space150,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space150,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  cardPressed: {
    transform: [{ scale: theme.motion.pressScale }],
  },
  photoWrap: {
    width: theme.home.tripPhotoSize,
    height: theme.home.tripPhotoSize,
    borderRadius: theme.radius.control,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceSunken,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  cardText: {
    flex: 1,
    flexShrink: 1,
    paddingRight: theme.spacing.space100,
  },
  cardPlaces: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  cardDates: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space050,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.space100,
    gap: theme.spacing.space100,
  },
});
