import { useCallback, useEffect, useState } from 'react';
import { getDemoTrips } from '../services/demo-trips';
import type { DemoTripsResponse } from '../services/demo-trips';

export type DemoTripsState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; response: DemoTripsResponse };

function errorMessage(error: unknown): string {
  console.error('Failed to load travel updates.', error);
  return 'We couldn’t load travel updates. Check your connection and try again.';
}

export function useDemoTrips() {
  const [state, setState] = useState<DemoTripsState>({ kind: 'loading' });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    getDemoTrips()
      .then((response) => {
        if (active) {
          setState({ kind: 'ready', response });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({ kind: 'error', message: errorMessage(error) });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await getDemoTrips(true);
      setState({ kind: 'ready', response });
    } catch (error) {
      setState({ kind: 'error', message: errorMessage(error) });
    } finally {
      setRefreshing(false);
    }
  }, []);

  return { state, refreshing, refresh };
}
