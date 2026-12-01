import { describe, expect, it } from '@jest/globals';
import { ADVISORY_WINDOW_DAYS } from '../../data/mock-advisories';
import type { MockAdvisory } from '../../data/mock-advisories';
import { addDaysIso } from '../date';
import { bannerSummary, stopSafetyFor } from '../safety';

const YELLOW_NARAN: MockAdvisory = {
  id: 'mock-naran-rain',
  locationId: 'naran',
  advisoryClass: 1,
  hazard: 'Heavy rain',
  tags: ['rain'],
  text: 'Heavy rain expected near Naran. Your plan is still fine.',
  source: 'Demo advisory (mock data)',
};

const RED_HUNZA: MockAdvisory = {
  id: 'test-hunza-landslide',
  locationId: 'hunza',
  advisoryClass: 2,
  hazard: 'Landslide',
  tags: ['landslide'],
  text: 'Landslide risk near Hunza. One of your stops is affected.',
  source: 'Demo advisory (mock data)',
};

// Today is 29 November 2026, so the advisory window runs to
// 12 December 2026: 14 days including today.
const TODAY = '2026-11-29';
const WINDOW_END = addDaysIso(TODAY, ADVISORY_WINDOW_DAYS - 1);

describe('stopSafetyFor', () => {
  it('is safe when no advisory covers the place', () => {
    expect(
      stopSafetyFor('hunza', '2026-12-01', '2026-12-03', [], TODAY),
    ).toEqual({ safety: 'safe', advisory: null });
  });

  it('is watch when a Class 1 advisory covers the place', () => {
    expect(
      stopSafetyFor('naran', '2026-12-01', '2026-12-03', [YELLOW_NARAN], TODAY),
    ).toEqual({ safety: 'watch', advisory: YELLOW_NARAN });
  });

  it('is alert when a Class 2 advisory covers the place', () => {
    expect(
      stopSafetyFor(
        'hunza',
        '2026-12-01',
        '2026-12-03',
        [YELLOW_NARAN, RED_HUNZA],
        TODAY,
      ),
    ).toEqual({ safety: 'alert', advisory: RED_HUNZA });
  });

  it('never shows green past the advisory window', () => {
    // The window ends on 12 December, so a stop ending on the
    // 13th has no data even though nothing warns about it.
    expect(WINDOW_END).toBe('2026-12-12');
    expect(
      stopSafetyFor('hunza', '2026-12-12', '2026-12-13', [], TODAY),
    ).toEqual({ safety: 'nodata', advisory: null });
  });

  it('a stop ending exactly on the last window day still has data', () => {
    expect(
      stopSafetyFor('hunza', '2026-12-10', '2026-12-12', [], TODAY),
    ).toEqual({ safety: 'safe', advisory: null });
  });

  it('a yellow advisory past the window is grey, not yellow', () => {
    expect(
      stopSafetyFor('naran', '2026-12-12', '2026-12-13', [YELLOW_NARAN], TODAY),
    ).toEqual({ safety: 'nodata', advisory: null });
  });
});

describe('bannerSummary', () => {
  const safe = { safety: 'safe' as const, advisoryText: null, name: 'Hunza' };
  const watch = {
    safety: 'watch' as const,
    advisoryText: YELLOW_NARAN.text,
    name: 'Naran',
  };
  const alert = {
    safety: 'alert' as const,
    advisoryText: RED_HUNZA.text,
    name: 'Hunza',
  };
  const nodata = { safety: 'nodata' as const, advisoryText: null, name: 'Skardu' };

  it('says all stops are clear when every stop is safe', () => {
    expect(bannerSummary([safe, safe])).toEqual({
      state: 'safe',
      title: 'All stops clear',
      body: 'No advisories cover your trip dates.',
    });
  });

  it('counts one watch stop and uses its advisory sentence', () => {
    expect(bannerSummary([safe, watch])).toEqual({
      state: 'watch',
      title: '1 stop needs attention',
      body: YELLOW_NARAN.text,
    });
  });

  it('counts two watch stops', () => {
    expect(bannerSummary([watch, watch]).title).toBe(
      '2 stops need attention',
    );
  });

  it('a red alert beats a yellow watch', () => {
    expect(bannerSummary([watch, alert])).toEqual({
      state: 'alert',
      title: '1 stop needs attention',
      body: RED_HUNZA.text,
    });
  });

  it('grey data beats green but never pretends to be a warning', () => {
    expect(bannerSummary([safe, nodata])).toEqual({
      state: 'nodata',
      title: 'No advisory data yet',
      body: 'Some of your dates are beyond the advisory window. Check again closer to your trip.',
    });
  });
});
