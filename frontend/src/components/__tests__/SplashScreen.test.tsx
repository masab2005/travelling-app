import { AccessibilityInfo } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import SplashScreen from '../SplashScreen';

// The reduced-motion path is the one this test can drive with fake
// timers: it finishes on a plain setTimeout. The animated path is
// covered by the web export smoke test, which proves the bundle builds
// and the screen mounts.
describe('SplashScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('renders the SafeSafar logo', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    const { getByTestId } = await render(<SplashScreen onFinish={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(getByTestId('splash-logo')).toBeTruthy();
  });

  it('calls onFinish promptly when reduced motion is on', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    const onFinish = jest.fn();
    await render(<SplashScreen onFinish={onFinish} />);
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('does not finish immediately when reduced motion is off', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    const onFinish = jest.fn();
    await render(<SplashScreen onFinish={onFinish} />);
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(onFinish).not.toHaveBeenCalled();
  });
});
