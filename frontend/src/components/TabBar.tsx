import { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import {
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { TABS } from '../navigation/tabs';
import { theme } from '../theme';
import TabBarBackground from './TabBarBackground';
import TabBarDisc from './TabBarDisc';
import TabBarSlotIcon from './TabBarSlotIcon';

// The bottom tab bar, after the Dribbble "Tab Menu" shot the user
// picked (shot 16023628 by Mater Agency): a floating dark pill bar
// with a raised circular disc for the active tab. When the tab
// changes, the disc sinks down, travels along the top edge of the
// bar as a small blob, then rises at the new tab and settles
// without overshooting. The bar's top edge dips in a smooth cradle
// under the disc and slides along with it, like the reference's
// jelly edge. The disc is brand blue, never the reference lime, and
// labels sit under the icons, where the reference has icons only:
// the user asked for labels. One deliberate deviation from
// DESIGN.md, user-approved: the bar is near-black on a light-theme
// app. The disc spring is critically damped (see theme.tabs), so
// there is no bounce or elastic overshoot: DESIGN.md bans those in
// product UI, and the user asked for the back-and-forth vibration
// to go.
//
// How it works: the disc's x is a shared value, sprung to the new
// tab's slot centre on a tab change. How sunk and how settled the
// disc is comes from how far it is from its target: fully sunk
// halfway between tabs, fully raised when it rests on one. The
// background path and the disc read those same shared values, so
// the cradle, the disc and the icons all move as one. With reduced
// motion on, the disc jumps straight to the new tab with no travel.

// The tab bar's props, taken from the Tabs component itself: Expo
// Router 58 vendors its own bottom-tabs types, and the separate
// @react-navigation/bottom-tabs package is not installed, so the
// type is derived from the tabBar prop instead of imported.
export type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

export default function TabBar({
  state,
  emitter,
  navigateToTab,
  insets,
}: TabBarProps) {
  const reduceMotion = useReducedMotion();
  const [barWidth, setBarWidth] = useState(0);
  const barWidthShared = useSharedValue(0);
  const discX = useSharedValue(0);
  const targetX = useSharedValue(0);
  const didInit = useRef(false);

  const slotWidth = barWidth > 0 ? barWidth / TABS.length : 0;
  const slotCenter = (index: number) => (index + 0.5) * slotWidth;

  useEffect(() => {
    barWidthShared.value = barWidth;
  }, [barWidth, barWidthShared]);

  useEffect(() => {
    if (barWidth === 0) {
      return;
    }
    const next = (state.index + 0.5) * (barWidth / TABS.length);
    targetX.value = next;
    if (!didInit.current) {
      // First layout: place the disc, do not animate it in from the
      // left edge.
      discX.value = next;
      didInit.current = true;
    } else if (reduceMotion) {
      discX.value = next;
    } else {
      discX.value = withSpring(next, theme.tabs.discSpring);
    }
  }, [barWidth, state.index, reduceMotion, discX, targetX]);

  // How far the disc is from its target, 0 to 1: fully sunk halfway
  // to the next tab, fully raised when it rests on one.
  const sinkFactor = useDerivedValue(() => {
    const slot = barWidthShared.value / TABS.length;
    if (slot === 0) {
      return 0;
    }
    return Math.min(Math.abs(discX.value - targetX.value) / (slot / 2), 1);
  });

  // How settled the disc is, 0 to 1: 1 when it rests on its tab.
  // The disc icon fades in with this, so it appears as the disc
  // rises at the new tab.
  const settled = useDerivedValue(() => {
    const distance = Math.abs(discX.value - targetX.value);
    return 1 - Math.min(distance / 30, 1);
  });

  const dipDepth = useDerivedValue(() => {
    const { dipRestDepth, dipTravelDepth } = theme.tabs;
    return dipRestDepth + (dipTravelDepth - dipRestDepth) * sinkFactor.value;
  });

  const onPressTab = (index: number) => {
    const route = state.routes[index];
    if (route === undefined) {
      return;
    }
    const event = emitter.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (state.index !== index && !event.defaultPrevented) {
      navigateToTab(route.key);
    }
  };

  return (
    <>
      {/* A canvas wash under the floating bar, so a list scrolling out
      of view fades instead of crossing the bar at full contrast. It is
      canvas coloured, not dark, so it reads as the page continuing
      behind a floating object. */}
      <View
        style={styles.scrim}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View
        testID="tab-bar"
        style={[
          styles.container,
          { bottom: insets.bottom + theme.tabs.barMarginBottom },
        ]}
        pointerEvents="box-none"
      >
        <View
          testID="tab-bar-pill"
          style={styles.bar}
          onLayout={(event) => {
            setBarWidth(event.nativeEvent.layout.width);
          }}
        >
          {barWidth > 0 ? (
            <TabBarBackground
              discX={discX}
              dipDepth={dipDepth}
              barWidth={barWidth}
            />
          ) : null}

          <View style={styles.tabsRow}>
            {state.routes.map((route, index) => {
              const tab = TABS.find((entry) => entry.name === route.name);
              if (tab === undefined) {
                return null;
              }
              const isFocused = state.index === index;
              return (
                <Pressable
                  key={route.key}
                  testID={`tab-${tab.name}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isFocused }}
                  accessibilityLabel={tab.title}
                  onPress={() => onPressTab(index)}
                  style={styles.tab}
                >
                  <TabBarSlotIcon
                    icon={tab.iconOutline}
                    slotX={slotCenter(index)}
                    discX={discX}
                  />
                  <Text
                    style={[
                      styles.label,
                      {
                        color: isFocused
                          ? theme.tabs.labelActive
                          : theme.tabs.labelInactive,
                      },
                    ]}
                  >
                    {tab.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {barWidth > 0 ? (
            <TabBarDisc
              discX={discX}
              sinkFactor={sinkFactor}
              settled={settled}
              barWidth={barWidth}
            />
          ) : null}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // The container floats above the screen and never blocks touches
  // outside the pill: only the bar itself takes touches.
  container: {
    position: 'absolute',
    left: theme.tabs.barMarginHorizontal,
    right: theme.tabs.barMarginHorizontal,
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: theme.tabs.scrimHeight,
    backgroundColor: theme.colors.canvas,
    opacity: 0.94,
  },
  bar: {
    position: 'relative',
    height: theme.tabs.barHeight,
  },
  tabsRow: {
    flexDirection: 'row',
    height: theme.tabs.barHeight,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space050,
    minHeight: 48,
  },
  label: {
    fontSize: theme.tabs.labelFontSize,
    fontWeight: '500',
    lineHeight: 16,
  },
});
