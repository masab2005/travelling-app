import { useCallback } from 'react';
import { router } from 'expo-router';
import TripSetupWizard from '../src/components/TripSetupWizard';
import { useTrips } from '../src/store/TripContext';
import type { HotelBand } from '../src/data/hotels';

// Thin route: the wizard lives in TripSetupWizard so it can be
// tested without the router. It sits outside the tab group on
// purpose: trip setup is a flow screen, not a tab, so it has no
// tab bar. Back on step 1 leaves the flow and returns to Home.
// Only an explicitly approved option is saved locally, then the
// finalized plan opens using the saved trip id.
export default function TripSetup() {
  const { createTrip } = useTrips();
  const handleComplete = useCallback(
    async (
      answers: Parameters<typeof createTrip>[0],
      hotelBand: HotelBand,
    ) => {
      const trip = await createTrip(answers, hotelBand);
      router.replace({
        pathname: '/plan',
        params: { tripId: trip.id },
      });
    },
    [createTrip],
  );

  return (
    <TripSetupWizard
      onExit={() => router.back()}
      onComplete={handleComplete}
    />
  );
}
