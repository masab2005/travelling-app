// The two trip photos, keyed by the trip's photo field. Static
// require() calls must be literal, so this is a map, not a function
// that builds a path. The hero and the trip card both read it, so a
// trip always shows its own photo in both places.
import type { TripPhoto } from '../types/trip';

export const TRIP_PHOTOS: Record<TripPhoto, number> = {
  hunza: require('../../assets/images/login-background.jpg'),
  'saif-ul-malook': require('../../assets/images/signup-background.jpg'),
};
