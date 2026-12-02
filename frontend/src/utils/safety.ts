// Safety states for a stop and for the plan banner, from the
// mock advisories in src/data/mock-advisories.ts. Pure functions
// with an explicit "today", so tests can pin the date instead of
// depending on the day they run.
import { ADVISORY_WINDOW_DAYS } from '../data/mock-advisories';
import type { MockAdvisory } from '../data/mock-advisories';
import type { DestinationId } from '../types/trip-setup';
import type { StopSafety } from '../types/itinerary';
import { addDaysIso } from './date';

export type StopSafetyResult = {
  safety: StopSafety;
  advisory: MockAdvisory | null;
};

// A stop is safe, watch or alert only when every one of its dates
// sits inside the advisory window. Past the window there is no
// data, so the stop is never shown green, per the planner rules
// spec section 2. A Class 2 advisory beats a Class 1 one.
export function stopSafetyFor(
  locationId: DestinationId,
  startIso: string,
  endIso: string,
  advisories: readonly MockAdvisory[],
  todayIso: string,
): StopSafetyResult {
  const windowEndIso = addDaysIso(todayIso, ADVISORY_WINDOW_DAYS - 1);
  if (endIso > windowEndIso) {
    return { safety: 'nodata', advisory: null };
  }
  const covering = advisories.filter(
    (advisory) => advisory.locationId === locationId,
  );
  const red = covering.find((advisory) => advisory.advisoryClass === 2);
  if (red !== undefined) {
    return { safety: 'alert', advisory: red };
  }
  const yellow = covering.find((advisory) => advisory.advisoryClass === 1);
  if (yellow !== undefined) {
    return { safety: 'watch', advisory: yellow };
  }
  return { safety: 'safe', advisory: null };
}

export type BannerState = 'safe' | 'watch' | 'alert' | 'nodata';

export type BannerSummary = {
  state: BannerState;
  title: string;
  body: string;
};

// The banner answers one question first: is my trip safe right
// now? The worst stop sets the banner: red alert beats caution beats
// grey beats green. The body names the reason in plain words,
// using the advisory sentence when there is one.
export function bannerSummary(
  stops: readonly {
    safety: StopSafety;
    advisoryText: string | null;
    name: string;
  }[],
): BannerSummary {
  const alerts = stops.filter((stop) => stop.safety === 'alert');
  const watches = stops.filter((stop) => stop.safety === 'watch');
  const noData = stops.filter((stop) => stop.safety === 'nodata');
  if (alerts.length > 0) {
    const count = alerts.length;
    return {
      state: 'alert',
      title:
        count === 1 ? '1 stop needs attention' : `${count} stops need attention`,
      body:
        alerts[0].advisoryText ??
        `A red alert covers ${alerts[0].name}.`,
    };
  }
  if (watches.length > 0) {
    const count = watches.length;
    return {
      state: 'watch',
      title:
        count === 1 ? '1 stop needs attention' : `${count} stops need attention`,
      body:
        watches[0].advisoryText ??
        `A caution advisory covers ${watches[0].name}.`,
    };
  }
  if (noData.length > 0) {
    return {
      state: 'nodata',
      title: 'No advisory data yet',
      body: 'Some of your dates are beyond the advisory window. Check again closer to your trip.',
    };
  }
  return {
    state: 'safe',
    title: 'All stops clear',
    body: 'No advisories cover your trip dates.',
  };
}
