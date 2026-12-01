import type { SavedTrip } from '../types/trip';

// Fixed examples used by component tests. App screens display trips
// from the signed-in user's local trip store instead.
export const SAMPLE_TRIPS: SavedTrip[] = [
  {
    id: 'sample-hunza-skardu',
    places: 'Hunza to Skardu',
    dates: '12-18 Dec 2026',
    days: 7,
    safety: 'safe',
    photo: 'hunza',
  },
  {
    id: 'sample-swat-naran',
    places: 'Swat to Naran',
    dates: '19-24 Dec 2026',
    days: 6,
    safety: 'watch',
    photo: 'saif-ul-malook',
  },
];
