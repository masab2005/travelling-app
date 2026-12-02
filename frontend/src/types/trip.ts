import type { TripSetupAnswers } from './trip-setup';
import type { HotelBand } from '../data/hotels';

// A saved trip on the Home screen: the places, the dates, and the
// safety of the trip for those dates. Safety is never colour alone:
// every trip card pairs the dot with the word, per DESIGN.md. The
// three levels come from the planner rules spec: Safe means no Class 2
// advisory covers the trip dates, Caution means a Class 1 advisory
// applies, and Red alert means a Class 2 advisory covers the trip.
export type TripSafety = 'safe' | 'watch' | 'alert' | 'nodata';

// The photo shown on the trip card, keyed by destination: the Hunza
// Valley photo for Hunza trips, the Saif-ul-Malook photo for Naran
// trips. Both photos already live in assets/images. A new
// destination adds a key here and one line in TripCard.
export type TripPhoto = 'hunza' | 'saif-ul-malook';

export type SavedTrip = {
  id: string;
  places: string;
  dates: string;
  // Length in days, inclusive of both dates. Stored rather than
  // re-derived from the display string: the card shows a formatted
  // range, and parsing display text back into a number is how
  // dates drift.
  days: number;
  safety: TripSafety;
  photo: TripPhoto;
};

export type SavedTripRecord = {
  id: string;
  ownerId: string;
  createdAt: string;
  hotelBand: HotelBand;
  answers: TripSetupAnswers;
};
