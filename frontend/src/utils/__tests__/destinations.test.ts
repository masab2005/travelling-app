import { describe, expect, it } from '@jest/globals';
import { suggestDestinationIds } from '../destinations';

describe('suggestDestinationIds', () => {
  it('suggests the 3 cheapest places by mid-band day cost midpoint', () => {
    // Midpoints: Chitral 9,850, Dir 11,675, Swat 14,250, then
    // Neelum 14,425, so the top 3 are Chitral, Dir, Swat.
    expect(suggestDestinationIds()).toEqual(['chitral', 'dir', 'swat']);
  });

  it('returns the requested count, still cheapest first', () => {
    expect(suggestDestinationIds(1)).toEqual(['chitral']);
    expect(suggestDestinationIds(2)).toEqual(['chitral', 'dir']);
  });
});
