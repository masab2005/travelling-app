// One stop on the plan timeline: the place, the hotel, the
// drive in, the day's cost and the safety dot, with a Plan B
// ready tag. Tapping opens the stop detail screen. The photo is
// the place's own photo, the same one the setup cards use.
//
// Rows stagger in by 40ms, transform only, never opacity: an
// element at opacity 0 is hidden from screen readers and from
// automated tests. Reduced motion turns the rise off. The effect
// that starts the animation sits above the animated style that
// reads the shared value, which the hooks lint rule requires.
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { ItineraryStop } from '../types/itinerary';
import { formatDateRange } from '../utils/date';
import { driveLabel, formatCostRange } from '../utils/itinerary';
import { DESTINATION_PHOTOS } from './destinationPhotos';
import PlanBTag from './PlanBTag';
import StatusLozenge from './StatusLozenge';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

type TimelineStopCardProps = {
  stop: ItineraryStop;
  index: number;
  onPress: (stop: ItineraryStop) => void;
};

export default function TimelineStopCard({
  stop,
  index,
  onPress,
}: TimelineStopCardProps) {
  const reduceMotion = useReducedMotion();
  const rise = useSharedValue(0);

  useEffect(() => {
    rise.value = withDelay(
      reduceMotion ? 0 : index * theme.motion.stagger,
      withTiming(1, { duration: theme.motion.duration.long }),
    );
  }, [rise, index, reduceMotion]);

  // A small rise from below, transform only.
  const riseStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - rise.value) * 12 }],
  }));

  return (
    <Animated.View style={riseStyle}>
      <Pressable
        testID={`timeline-stop-${stop.destinationId}`}
        accessibilityRole="button"
        accessibilityLabel={`${stop.name}, ${formatDateRange(stop.startDate, stop.endDate)}, details`}
        onPress={() => onPress(stop)}
        style={({ pressed }) => [
          styles.card,
          pressed ? styles.cardPressed : null,
        ]}
      >
        <GlassLayer />
        <View style={styles.photoWrap}>
          <Image
            testID={`timeline-stop-photo-${stop.destinationId}`}
            source={DESTINATION_PHOTOS[stop.destinationId]}
            resizeMode="cover"
            style={styles.photo}
            importantForAccessibility="no"
            accessibilityElementsHidden
          />
          <View style={styles.lozengeWrap}>
            <StatusLozenge
              safety={stop.safety}
              tone="photo"
              testID={`timeline-stop-safety-${stop.destinationId}`}
            />
          </View>
        </View>
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={2}>
            {stop.name}
          </Text>
          <Text style={styles.meta}>
            {`${formatDateRange(stop.startDate, stop.endDate)} · ${stop.days} ${stop.days === 1 ? 'day' : 'days'}`}
          </Text>
          <View style={styles.line}>
            <Ionicons
              name="bed-outline"
              size={16}
              color={theme.colors.textSubtle}
            />
            <Text style={styles.lineText}>{stop.hotel.name}</Text>
          </View>
          <View style={styles.line}>
            <Ionicons
              name="car-outline"
              size={16}
              color={theme.colors.textSubtle}
            />
            <Text style={styles.lineText}>{driveLabel(stop)}</Text>
          </View>
          <Text style={styles.cost}>
            {`${formatCostRange(stop.dayCostLowPkr, stop.dayCostHighPkr)} a day`}
          </Text>
          <PlanBTag testID={`timeline-stop-planb-${stop.destinationId}`} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: GLASS_SURFACE,
    borderRadius: theme.radius.surface,
    borderWidth: 1,
    borderColor: GLASS_RIM,
    overflow: 'hidden',
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  cardPressed: {
    transform: [{ scale: theme.motion.pressScale }],
  },
  // The photo is the top of the card, the same shape as the setup
  // destination cards: at 320px a photo beside the text leaves
  // about 150px for the name, the drive line and the cost, so the
  // place name truncated to a few characters. Full width, the
  // body gets the whole card and every line fits.
  photoWrap: {
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: theme.wizard.destinationPhotoHeight,
  },
  // The safety lozenge sits on the photo, the NextTripCard
  // pattern: a frosted white pill, so it reads on any image.
  lozengeWrap: {
    position: 'absolute',
    top: theme.spacing.space150,
    right: theme.spacing.space150,
  },
  body: {
    padding: theme.spacing.space200,
    gap: theme.spacing.space100,
  },
  name: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  meta: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space050,
  },
  lineText: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    flex: 1,
    flexShrink: 1,
  },
  cost: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: theme.spacing.space050,
  },
});
