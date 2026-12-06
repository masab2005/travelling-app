import type { ReactNode } from 'react';
import { View as MockView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import TabBar from '../TabBar';
import type { TabBarProps } from '../TabBar';
import { theme } from '../../theme';

// Reanimated and react-native-svg are native animation libraries:
// under Jest they are replaced with plain stand-ins. The stand-ins
// run the style functions once with shared values as plain objects,
// which is enough to test the bar's structure and tab presses; the
// real animation is judged on a phone, not here.
jest.mock('react-native-reanimated', () => {
  return {
    __esModule: true,
    default: {
      View: MockView,
      createAnimatedComponent: (Component: unknown) => Component,
    },
    useSharedValue: (initial: number) => ({ value: initial }),
    useDerivedValue: (fn: () => unknown) => ({ value: fn() }),
    useAnimatedStyle: (fn: () => object) => fn(),
    useAnimatedProps: (fn: () => object) => fn(),
    useReducedMotion: () => false,
    withSpring: (value: number) => value,
    withTiming: (value: number) => value,
  };
});

jest.mock('react-native-svg', () => {
  const Passthrough = ({ children }: { children?: ReactNode }) => (
    <>{children}</>
  );
  return {
    __esModule: true,
    default: Passthrough,
    Svg: Passthrough,
    Path: () => null,
    Defs: Passthrough,
    Filter: Passthrough,
    FeDropShadow: () => null,
  };
});

const ROUTES = [
  { key: 'home-key', name: 'home' },
  { key: 'my-trips-key', name: 'my-trips' },
  { key: 'alerts-key', name: 'alerts' },
  { key: 'settings-key', name: 'settings' },
];

describe('TabBar', () => {
  const renderBar = async (index = 0) => {
    const emit = jest.fn((_event: unknown) => ({
      defaultPrevented: false,
    }));
    const navigateToTab = jest.fn();
    const props = {
      state: { index, routes: ROUTES },
      descriptors: {},
      emitter: { emit },
      navigateToTab,
      insets: { top: 0, bottom: 0, left: 0, right: 0 },
    } as unknown as TabBarProps;
    const utils = await render(<TabBar {...props} />);
    return { ...utils, emit, navigateToTab, props };
  };

  it('renders four tabs with labels under the icons', async () => {
    const { getByText, getByTestId } = await renderBar();
    expect(getByTestId('tab-bar')).toBeTruthy();
    expect(getByTestId('tab-home')).toBeTruthy();
    expect(getByTestId('tab-my-trips')).toBeTruthy();
    expect(getByTestId('tab-alerts')).toBeTruthy();
    expect(getByTestId('tab-settings')).toBeTruthy();
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('My trips')).toBeTruthy();
    expect(getByText('Alerts')).toBeTruthy();
    expect(getByText('Settings')).toBeTruthy();
  });

  it('marks the active tab selected and the rest unselected', async () => {
    const { getByTestId } = await renderBar(2);
    expect(getByTestId('tab-alerts').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(getByTestId('tab-home').props.accessibilityState).toEqual({
      selected: false,
    });
    expect(getByTestId('tab-my-trips').props.accessibilityState).toEqual({
      selected: false,
    });
    expect(getByTestId('tab-settings').props.accessibilityState).toEqual({
      selected: false,
    });
  });

  it('emits tabPress and navigates when another tab is pressed', async () => {
    const { getByTestId, emit, navigateToTab } = await renderBar(0);
    await fireEvent.press(getByTestId('tab-alerts'));
    expect(emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'alerts-key',
      canPreventDefault: true,
    });
    expect(navigateToTab).toHaveBeenCalledWith('alerts-key');
  });

  it('does not navigate when the focused tab is pressed', async () => {
    const { getByTestId, emit, navigateToTab } = await renderBar(1);
    await fireEvent.press(getByTestId('tab-my-trips'));
    expect(emit).toHaveBeenCalledTimes(1);
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('uses a floating rounded glass dock with a warm active icon pill', async () => {
    const { getByTestId } = await renderBar(0);
    expect(getByTestId('tab-bar')).toHaveStyle({ backgroundColor: 'transparent' });
    expect(getByTestId('tab-bar-pill')).toHaveStyle({
      backgroundColor: theme.tabs.barBackground,
      borderRadius: 999,
      minHeight: 62,
    });
    expect(getByTestId('tab-bar-glass-blur', { includeHiddenElements: true })).toBeTruthy();
    expect(getByTestId('tab-active-icon-wrap')).toHaveStyle({
      backgroundColor: theme.tabs.selectedBackground,
    });
  });

  it('uses the solid Font Awesome route glyph for My trips', async () => {
    const { getByTestId } = await renderBar(0);
    expect(getByTestId('my-trips-route-icon').props.accessibilityLabel).toBe('Font Awesome solid route icon');
  });

  it('wraps each tab glyph in a full-turn animated icon layer', async () => {
    const { getByTestId } = await renderBar(0);
    const animatedIcon = getByTestId('tab-icon-motion-home');
    expect(animatedIcon.props.style.transform[1].rotateY).toBeDefined();
    expect(getByTestId('tab-home')).toBeTruthy();
  });
});
