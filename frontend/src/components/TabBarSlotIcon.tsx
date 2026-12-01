import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import type { TabIconName } from '../navigation/tabs';
import { theme } from '../theme';

type TabBarSlotIconProps = {
  icon: TabIconName;
  slotX: number;
  discX: SharedValue<number>;
};

// The icon inside the bar for one tab. It fades out while the disc
// sits over its slot and returns as the disc travels away, which is
// the reference behaviour: the old icon disappears while the blob
// travels and comes back once it has gone.
export default function TabBarSlotIcon({
  icon,
  slotX,
  discX,
}: TabBarSlotIconProps) {
  const style = useAnimatedStyle(() => {
    const distance = Math.abs(discX.value - slotX);
    return { opacity: Math.min(Math.max((distance - 20) / 30, 0), 1) };
  });
  return (
    <Animated.View
      style={style}
      accessibilityElementsHidden
      testID={`tab-icon-${icon}`}
    >
      <Ionicons
        name={icon}
        size={theme.tabs.iconSize}
        color={theme.tabs.iconInactive}
      />
    </Animated.View>
  );
}
