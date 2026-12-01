// The answers the trip setup wizard collects, in one object:
// the plan screen needs all of them, so they live together from
// the first step instead of scattered across screens. Fields for
// later steps start empty: city and dates are null until picked,
// places and interests are empty lists, travellers start at 1,
// priority is null until a card is picked. Budget is the
// exception: it starts at the default 60,000, so step 5 always
// has an answer. Dates are ISO strings (YYYY-MM-DD).

// The 10 start cities from Flow 1, in the order the user gave:
// the dropdown lists them in this order.
export type StartCity =
  | 'Islamabad'
  | 'Lahore'
  | 'Karachi'
  | 'Peshawar'
  | 'Faisalabad'
  | 'Multan'
  | 'Hyderabad'
  | 'Quetta'
  | 'Sialkot'
  | 'Gujranwala';

export const START_CITIES: readonly StartCity[] = [
  'Islamabad',
  'Lahore',
  'Karachi',
  'Peshawar',
  'Faisalabad',
  'Multan',
  'Hyderabad',
  'Quetta',
  'Sialkot',
  'Gujranwala',
];

// The 9 destinations, by the location ids in the travel dataset.
// Screen 3 lets the user pick several.
export type DestinationId =
  | 'hunza'
  | 'skardu'
  | 'gilgit'
  | 'naran'
  | 'swat'
  | 'murree'
  | 'chitral'
  | 'dir'
  | 'neelum';

// The 6 interest tags from Flow 1. Screen 4 lets the user pick
// several, and at least one is required.
export type InterestTag =
  | 'nature'
  | 'adventure'
  | 'culture'
  | 'relaxation'
  | 'food'
  | 'trekking';

// Repair priority from screen 6: the three big cards.
export type RepairPriority = 'cheap' | 'interests' | 'close';

// Budget and group from screen 5. The slider starts at
// PKR 60,000, which is the value that gives the user's own
// example line ("About PKR 12,000 per day" for a 5-day trip),
// and the traveller counter starts at 1. Both fields have a
// value from the start, so step 5 always has an answer and Next
// is enabled on it from the start, unlike steps 1-4.
export const DEFAULT_BUDGET_PKR = 60_000;
export const BUDGET_MIN_PKR = 10_000;
export const BUDGET_MAX_PKR = 500_000;
export const BUDGET_STEP_PKR = 5_000;
export const TRAVELERS_MIN = 1;
export const TRAVELERS_MAX = 10;

export type TripSetupAnswers = {
  city: StartCity | null;
  startDate: string | null;
  endDate: string | null;
  places: DestinationId[];
  interests: InterestTag[];
  budgetPkr: number;
  travelers: number;
  priority: RepairPriority | null;
};

export const EMPTY_TRIP_SETUP_ANSWERS: TripSetupAnswers = {
  city: null,
  startDate: null,
  endDate: null,
  places: [],
  interests: [],
  budgetPkr: DEFAULT_BUDGET_PKR,
  travelers: 1,
  priority: null,
};

// The wizard asks one question per screen, six screens in all,
// then a loading screen and the plan.
export const TOTAL_SETUP_STEPS = 6;
