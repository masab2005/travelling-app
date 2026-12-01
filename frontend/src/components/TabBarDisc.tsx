import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { TABS } from '../navigation/tabs';
import type { TabIconName } from '../navigation/tabs';
import { theme } from '../theme';

type DiscIconProps = {
  icon: TabIconName;
  slotX: number;
  discX: SharedValue<number>;
};

// One icon inside the disc. All four are stacked in the disc; only
// the one nearest the disc is visible, so the disc is a plain blob
// mid-travel and the new icon appears as it rises at the new tab.
function DiscIcon({ icon, slotX, discX }: DiscIconProps) {
  const style = useAnimatedStyle(() => {
    const distance = Math.abs(discX.value - slotX);
    return { opacity: 1 - Math.min(distance / 30, 1) };
  });
  return (
    <Animated.View
      style={[styles.discIcon, style]}
      pointerEvents="none"
      accessibilityElementsHidden
    >
      <Ionicons
        name={icon}
        size={theme.tabs.iconActiveSize}
        color={theme.tabs.iconActive}
      />
    </Animated.View>
  );
}

type TabBarDiscProps = {
  discX: SharedValue<number>;
  sinkFactor: SharedValue<number>;
  settled: SharedValue<number>;
  barWidth: number;
};

// The raised circular disc for the active tab. It straddles the
// bar's top edge: its centre rests 14 above the edge, so 42 of it
// sits above the bar and 14 in the cradle. The sink moves it down
// and shrinks it while it travels, never the layout; the icons
// fade in with how settled the disc is, so the new icon appears as
// the disc rises at the new tab.
export default function TabBarDisc({
  discX,
  sinkFactor,
  settled,
  barWidth,
}: TabBarDiscProps) {
  const discStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: discX.value - theme.tabs.discSize / 2 },
      { translateY: sinkFactor.value * theme.tabs.discSink },
      { scale: 1 - 0.45 * sinkFactor.value },
    ],
  }));

  const discIconStyle = useAnimatedStyle(() => ({
    opacity: settled.value,
  }));

  const slotCenter = (index: number) =>
    (index + 0.5) * (barWidth / TABS.length);

  return (
    <Animated.View
      testID="tab-disc"
      style={[styles.disc, discStyle]}
      pointerEvents="none"
    >
      <Animated.View style={[styles.discIcons, discIconStyle]}>
        {TABS.map((tab, index) => (
          <DiscIcon
            key={tab.name}
            icon={tab.icon}
            slotX={slotCenter(index)}
            discX={discX}
          />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  disc: {
    position: 'absolute',
    top: -(theme.tabs.discSize / 2 + theme.tabs.discRestOffset),
    left: 0,
    width: theme.tabs.discSize,
    height: theme.tabs.discSize,
    borderRadius: theme.tabs.discSize / 2,
    backgroundColor: theme.colors.brand,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  discIcons: {
    flex: 1,
  },
  discIcon: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
