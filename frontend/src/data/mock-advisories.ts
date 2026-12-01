// MOCK advisories for the demo. These are NOT real NDMA or PMD
// advisories. They exist so the plan screen can show its safety
// states (green, yellow, grey) before the backend exists, and
// they are labelled MOCK in the code and in the UI freshness line.
// Never present them as real advisory data.
//
// The window: a mock advisory is "checked" today and covers trip
// dates from today up to ADVISORY_WINDOW_DAYS ahead. A stop whose
// dates fall past the window shows the grey "No advisory data
// yet" badge, per the planner rules spec section 2: it is never
// shown green. An advisory entry covers the whole window for its
// location, so any trip to that location inside the window shows
// its state.
import type { DestinationId } from '../types/trip-setup';

export const ADVISORY_WINDOW_DAYS = 14;

export type MockAdvisory = {
  id: string;
  locationId: DestinationId;
  // Class 1 is a yellow Watch, Class 2 a red High alert, per the
  // flows document and the classifier guide.
  advisoryClass: 1 | 2;
  hazard: string;
  tags: string[];
  // The advisory sentence, in plain words.
  text: string;
  source: string;
};

export const MOCK_ADVISORIES: readonly MockAdvisory[] = [
  {
    id: 'mock-naran-rain',
    locationId: 'naran',
    advisoryClass: 1,
    hazard: 'Heavy rain',
    tags: ['rain'],
    text: 'Heavy rain expected near Naran. Your plan is still fine.',
    source: 'Demo advisory (mock data)',
  },
];
