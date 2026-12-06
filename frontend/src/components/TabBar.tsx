import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { TABS } from '../navigation/tabs';
import { theme } from '../theme';

type TabRoute = { key: string; name: string };
export type TabBarProps = {
  state: { index: number; routes: TabRoute[] };
  emitter: { emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (key: string) => void;
  insets?: { top: number; bottom: number; left: number; right: number };
};

/** Expo-native glass dock: rounded blurred capsule, touch-safe labels, active pill and web hover tooltip. */
export default function TabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [spinValues] = useState(() => state.routes.map(() => new Animated.Value(0)));
  const bottomInset = insets?.bottom ?? 0;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => { if (mounted) setReduceMotion(enabled); })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const spinIcon = (index: number) => {
    if (reduceMotion) return;
    const spin = spinValues[index];
    if (!spin) return;
    spin.stopAnimation();
    spin.setValue(0);
    Animated.timing(spin, {
      toValue: 1,
      duration: 560,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) spin.setValue(0);
    });
  };

  const onPressTab = (index: number) => {
    const route = state.routes[index];
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (state.index !== index && !event.defaultPrevented) navigateToTab(route.key);
  };

  return (
    <View
      testID="tab-bar"
      style={[styles.container, { bottom: Math.max(bottomInset + 10, 12) }]}
      pointerEvents="box-none"
      accessibilityRole="tablist"
    >
      <View testID="tab-bar-pill" style={styles.dock}>
        <BlurView
          testID="tab-bar-glass-blur"
          intensity={72}
          tint="dark"
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <View pointerEvents="none" style={styles.glassWash} />
        {state.routes.map((route, index) => {
          const tab = TABS.find((entry) => entry.name === route.name);
          if (!tab) return null;
          const focused = state.index === index;
          const hovered = hoveredIndex === index;
          const iconColor = focused ? theme.tabs.iconActive : theme.tabs.iconInactive;
          return (
            <Pressable
              key={route.key}
              testID={`tab-${tab.name}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.title}
              onPress={() => onPressTab(index)}
              onPressIn={() => spinIcon(index)}
              onHoverIn={() => {
                setHoveredIndex(index);
                spinIcon(index);
              }}
              onHoverOut={() => setHoveredIndex((current) => current === index ? null : current)}
              style={({ pressed }) => [
                styles.tab,
                hovered ? styles.tabHovered : null,
                pressed ? styles.pressed : null,
              ]}
            >
              {hovered ? (
                <View pointerEvents="none" style={styles.tooltip}>
                  <Text style={styles.tooltipText}>{tab.title}</Text>
                </View>
              ) : null}
              <Animated.View
                testID={`tab-icon-motion-${tab.name}`}
                style={{
                  transform: [
                    { perspective: 700 },
                    {
                      rotateY: spinValues[index]?.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg'],
                      }) ?? '0deg',
                    },
                  ],
                }}
              >
                <View
                  testID={tab.name === 'my-trips' ? 'my-trips-route-icon' : focused ? 'tab-active-icon-wrap' : undefined}
                  accessibilityLabel={tab.name === 'my-trips' ? 'Font Awesome solid route icon' : undefined}
                  style={[styles.iconWrap, focused ? styles.iconWrapSelected : null]}
                >
                  {tab.name === 'my-trips' ? (
                    <FontAwesome5 name="route" solid size={theme.tabs.iconSize} color={iconColor} />
                  ) : (
                    <Ionicons
                      name={focused ? tab.icon : tab.iconOutline}
                      size={theme.tabs.iconSize}
                      color={iconColor}
                    />
                  )}
                </View>
              </Animated.View>
              <Text style={[styles.label, focused ? styles.labelSelected : null]}>{tab.title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 20,
    backgroundColor: 'transparent',
  },
  dock: {
    position: 'relative',
    overflow: 'hidden',
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.tabs.barRadius,
    borderWidth: 1,
    borderColor: theme.tabs.barBorder,
    backgroundColor: theme.tabs.barBackground,
    paddingHorizontal: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.30,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  glassWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.045)',
  },
  tab: {
    position: 'relative',
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    borderRadius: 999,
  },
  tabHovered: {
    transform: [{ translateY: -2 }, { scale: 1.03 }],
  },
  pressed: { opacity: 0.78, transform: [{ scale: 0.96 }] },
  iconWrap: {
    width: 38,
    height: 26,
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapSelected: {
    backgroundColor: theme.tabs.selectedBackground,
    borderWidth: 1,
    borderColor: 'rgba(240, 165, 143, 0.18)',
  },
  label: {
    fontFamily: 'Poppins-Medium',
    fontSize: theme.tabs.labelFontSize,
    lineHeight: 16,
    color: theme.tabs.labelInactive,
  },
  labelSelected: { color: theme.tabs.labelActive },
  tooltip: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    backgroundColor: 'rgba(20, 20, 22, 0.94)',
    zIndex: 30,
  },
  tooltipText: {
    color: '#F7F4EF',
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    lineHeight: 16,
  },
});
