// "Suggest for me" for setup step 3: the 3 destinations with the
// lowest mid-band day cost. The ranking uses the midpoint of each
// destination's daily cost range, so a place with a cheap low end
// but a very wide range does not beat a place that is cheap all
// through. Ties break towards the lower low end, so the result is
// stable. This is cost-based only for now: the planner rules spec
// section 4 ranks by interest first, then cost, and filters out
// places with a Class 2 advisory, but step 3 runs before interests
// are picked (step 4) and there are no advisories in the app yet,
// so neither filter can run. Safety-based filtering comes later,
// once mock advisories exist. Do not invent advisory data here.
import { DESTINATIONS } from '../data/destinations';
import type { DestinationId } from '../types/trip-setup';

export function suggestDestinationIds(count = 3): DestinationId[] {
  return [...DESTINATIONS]
    .sort((a, b) => {
      const aMid = (a.dailyCostLowPkr + a.dailyCostHighPkr) / 2;
      const bMid = (b.dailyCostLowPkr + b.dailyCostHighPkr) / 2;
      return aMid - bMid || a.dailyCostLowPkr - b.dailyCostLowPkr;
    })
    .slice(0, count)
    .map((destination) => destination.id);
}
