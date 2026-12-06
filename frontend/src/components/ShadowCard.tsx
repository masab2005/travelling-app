import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { theme } from '../theme';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

// A white card that lifts on a soft shadow instead of a border. One
// padding, one radius, one shadow, so every card in the app sits on
// the same plane. The shadow is low opacity with a large blur, which
// is what reads as soft rather than as a drop shadow from 2012.
type ShadowCardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  testID?: string;
};

export default function ShadowCard({
  children,
  style,
  padding = theme.spacing.space300,
  testID,
}: ShadowCardProps) {
  return (
    <View testID={testID} style={[styles.card, { padding }, style]}>
      <GlassLayer />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
});
