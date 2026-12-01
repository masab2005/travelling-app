// The 9 destinations for setup step 3, in the order the user gave
// in the flow plan: Hunza, Skardu, Gilgit, Naran, Swat, Murree and
// Galliyat, Chitral, Dir, Neelum Valley. The name is the display
// name on the card; the id is the location id in the travel
// dataset, which is what the plan screen needs.

// Daily cost range: the mid-band day cost per person for 2
// travellers sharing, from the planner rules spec section 1
// (food + hotel share + car share). Food is the mid food figure
// from daily_costs.csv; hotel share is a mid-band nightly price
// from hotels.csv divided by 2; car share is the car range from
// daily_costs.csv divided by 2. The low end pairs the cheapest
// mid hotel with the cheapest car, the high end pairs the
// priciest mid hotel with the priciest car. Rounded to the
// nearest 50 PKR. Computed from the dataset CSVs in
// workspace/your_files/travel-dataset/ on 2026-11-29.
import type { DestinationId } from '../types/trip-setup';

export type Destination = {
  id: DestinationId;
  name: string;
  dailyCostLowPkr: number;
  dailyCostHighPkr: number;
};

export const DESTINATIONS: readonly Destination[] = [
  { id: 'hunza', name: 'Hunza', dailyCostLowPkr: 12750, dailyCostHighPkr: 24000 },
  { id: 'skardu', name: 'Skardu', dailyCostLowPkr: 16000, dailyCostHighPkr: 23000 },
  { id: 'gilgit', name: 'Gilgit', dailyCostLowPkr: 12500, dailyCostHighPkr: 22250 },
  { id: 'naran', name: 'Naran', dailyCostLowPkr: 12000, dailyCostHighPkr: 20500 },
  { id: 'swat', name: 'Swat', dailyCostLowPkr: 10750, dailyCostHighPkr: 17750 },
  {
    id: 'murree',
    name: 'Murree and Galliyat',
    dailyCostLowPkr: 10750,
    dailyCostHighPkr: 18550,
  },
  { id: 'chitral', name: 'Chitral', dailyCostLowPkr: 9150, dailyCostHighPkr: 10550 },
  { id: 'dir', name: 'Dir', dailyCostLowPkr: 8500, dailyCostHighPkr: 14850 },
  {
    id: 'neelum',
    name: 'Neelum Valley',
    dailyCostLowPkr: 10250,
    dailyCostHighPkr: 18600,
  },
];
