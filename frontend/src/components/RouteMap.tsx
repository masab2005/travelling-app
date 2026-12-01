// The map toggle on the plan screen: a simple schematic of the
// route, not a real map. Coloured pins for the stops, joined by
// the route, with the drive time on each leg. No map package, no
// live navigation: the spec calls the map toggle a display of
// pins and the route from distances.csv.
//
// Each pin is a safety dot, and the safety word sits beside the
// place name, so the map never means anything by colour alone.
// The first pin is the start city; every leg shows its real
// drive time from the bundled distances.
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import type { ItineraryStop, StopSafety } from '../types/itinerary';
import { formatDateRange } from '../utils/date';
import { driveLabel } from '../utils/itinerary';
import ShadowCard from './ShadowCard';
import StatusLozenge from './StatusLozenge';

const PIN_COLOR: Record<StopSafety, string> = {
  safe: theme.colors.success.icon,
  watch: theme.colors.warning.icon,
  alert: theme.colors.danger.icon,
  nodata: theme.colors.textMuted,
};

type RouteMapProps = {
  origin: string | null;
  stops: ItineraryStop[];
  testID?: string;
};

export default function RouteMap({ origin, stops, testID }: RouteMapProps) {
  return (
    <ShadowCard testID={testID}>
      <View style={styles.row}>
        <View style={styles.rail}>
          <View style={[styles.pin, styles.originPin]} />
        </View>
        <View style={styles.textBlock}>
          <Text style={styles.name}>
            {origin !== null ? `Start in ${origin}` : 'Start'}
          </Text>
          <Text style={styles.meta}>Starting city</Text>
        </View>
      </View>
      {stops.map((stop) => (
        <View key={stop.id}>
          <View style={styles.row}>
            <View style={styles.rail}>
              <View style={styles.leg} />
            </View>
            <Text style={styles.legLabel}>
              {driveLabel(stop)}
            </Text>
          </View>
          <View style={styles.row}>
            <View style={styles.rail}>
              <View
                testID={`route-pin-${stop.destinationId}`}
                style={[
                  styles.pin,
                  { backgroundColor: PIN_COLOR[stop.safety] },
                ]}
              />
            </View>
            <View style={styles.textBlock}>
              <View style={styles.nameRow}>
                <Text style={styles.name} numberOfLines={1}>
                  {stop.name}
                </Text>
                <StatusLozenge
                  safety={stop.safety}
                  testID={`route-safety-${stop.destinationId}`}
                />
              </View>
              <Text style={styles.meta}>
                {`${formatDateRange(stop.startDate, stop.endDate)} · ${stop.days} ${stop.days === 1 ? 'day' : 'days'}`}
              </Text>
            </View>
          </View>
        </View>
      ))}
    </ShadowCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space150,
  },
  rail: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  pin: {
    width: 14,
    height: 14,
    borderRadius: theme.radius.full,
  },
  originPin: {
    backgroundColor: theme.colors.textMuted,
  },
  // The leg between two pins: a quiet vertical line in the rail,
  // with the drive time beside it.
  leg: {
    width: 2,
    height: 28,
    backgroundColor: theme.colors.borderStrong,
  },
  legLabel: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
    flex: 1,
    flexShrink: 1,
  },
  textBlock: {
    flex: 1,
    paddingVertical: theme.spacing.space100,
    gap: theme.spacing.space050,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.space100,
  },
  name: {
    ...theme.typography.heading,
    color: theme.colors.text,
    flex: 1,
    flexShrink: 1,
  },
  meta: {
    ...theme.typography.secondary,
    color: theme.colors.textSubtle,
  },
});
