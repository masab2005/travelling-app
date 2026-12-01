import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { SavedTrip } from '../types/trip';
import StatusLozenge from './StatusLozenge';
import { TRIP_PHOTOS } from './tripPhotos';

// The current trip: a large photo card, the same shape the reference
// travel apps use for a destination. The photo is the card, with the
// safety status in the top corner and the trip name and dates sitting
// on the photo under a soft wash. The whole card is white at rest and
// the photo fills it edge to edge.
//
// This replaced the previous stacked photo-plus-body card because the
// reference grammar puts the photograph first: on a travel screen the
// image is the content, and the metadata is a caption on it.
type NextTripCardProps = {
  trip?: SavedTrip;
  onPress?: () => void;
};

export default function NextTripCard({ trip, onPress }: NextTripCardProps) {
  if (trip === undefined) {
    return (
      <View testID="current-trip-card" style={[styles.card, styles.emptyCard]}>
        <View style={styles.emptyIcon} accessibilityElementsHidden>
          <Ionicons name="map-outline" size={22} color={theme.colors.brand} />
        </View>
        <Text style={styles.emptyTitle}>No current trip yet</Text>
        <Text style={styles.emptyMeta}>
          Plan one and SafeSafar checks the roads before you go.
        </Text>
      </View>
    );
  }

  const content = (
    <>
      <Image
        testID={`trip-photo-${trip.id}`}
        source={TRIP_PHOTOS[trip.photo]}
        resizeMode="cover"
        style={styles.photo}
        importantForAccessibility="no"
        accessibilityElementsHidden
      />
      <View
        style={styles.wash}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View style={styles.lozengeWrap}>
        <StatusLozenge
          safety={trip.safety}
          tone="photo"
          testID={`trip-safety-${trip.id}`}
        />
      </View>
      <View style={styles.textBlock}>
        <Text style={styles.kicker}>Current trip</Text>
        <Text style={styles.title} numberOfLines={2}>
          {trip.places}
        </Text>
        <Text style={styles.meta}>
          {`${trip.dates} · ${trip.days} days`}
        </Text>
      </View>
    </>
  );

  if (onPress === undefined) {
    return (
      <View testID="current-trip-card" style={styles.card}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID="current-trip-card"
      accessibilityRole="button"
      accessibilityLabel={`Current trip: ${trip.places}, ${trip.dates}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed ? styles.cardPressed : null,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: theme.home.nextTripCardHeight,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    backgroundColor: theme.colors.muted,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
  },
  photo: {
    ...StyleSheet.absoluteFill,
  },
  // A wash only behind the text, not over the whole photo: the
  // reference keeps the image bright and darkens just the caption
  // area, so the photo still reads as a photo.
  wash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.blanket,
    opacity: 0.3,
  },
  lozengeWrap: {
    position: 'absolute',
    top: theme.spacing.space150,
    right: theme.spacing.space150,
  },
  textBlock: {
    position: 'absolute',
    left: theme.spacing.space200,
    right: theme.spacing.space200,
    bottom: theme.spacing.space200,
  },
  kicker: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    color: theme.colors.textInverse,
    opacity: 0.8,
    marginBottom: theme.spacing.space050,
  },
  title: {
    ...theme.typography.sectionTitle,
    color: theme.colors.textInverse,
  },
  meta: {
    ...theme.typography.secondary,
    color: theme.colors.textInverse,
    opacity: 0.85,
    marginTop: theme.spacing.space050,
  },
  // The empty card is quiet: no photo, a tinted disc, and copy that
  // says what will appear here.
  emptyCard: {
    backgroundColor: theme.colors.muted,
    padding: theme.spacing.space300,
    justifyContent: 'center',
    gap: theme.spacing.space050,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.space100,
  },
  emptyTitle: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  emptyMeta: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
  },
});
