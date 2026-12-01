import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { router } from 'expo-router';
import { AuthProvider, useAuth } from '../../store/AuthContext';
import type { MockUser } from '../../types/user';
import LoginRoute from '../../../app/login';
import SignupRoute from '../../../app/signup';

// The router is mocked with fresh jest functions created inside the
// factory: the factory cannot reference variables from this file,
// so the mocked router is read back through the import above and
// asserted on with jest.mocked.
jest.mock('expo-router', () => ({
  __esModule: true,
  router: { replace: jest.fn(), push: jest.fn() },
}));

// The route files are thin wrappers around the forms: they sign the
// user in (so Home can greet them) and then replace the stack with
// home. This test proves that wiring, for both login and signup.

describe('login and signup routes', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    jest.mocked(router.replace).mockClear();
    jest.mocked(router.push).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  const holder: { currentUser?: MockUser | null } = {};

  const Probe = () => {
    const { currentUser } = useAuth();
    useEffect(() => {
      holder.currentUser = currentUser;
    });
    return null;
  };

  it('signs in and goes home on a correct login', async () => {
    const { getByTestId } = await render(
      <AuthProvider>
        <Probe />
        <LoginRoute />
      </AuthProvider>,
    );
    await fireEvent.changeText(
      getByTestId('email-field'),
      'masab@safesafar.app',
    );
    await fireEvent.changeText(getByTestId('password-field'), 'hunza2026');
    await fireEvent.press(getByTestId('login-button'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(holder.currentUser?.id).toBe('masab');
    expect(holder.currentUser?.name).toBe('Muhammad Masab');
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/home');
  });

  it('signs in the new account and goes home on signup', async () => {
    const { getByTestId } = await render(
      <AuthProvider>
        <Probe />
        <SignupRoute />
      </AuthProvider>,
    );
    await fireEvent.changeText(getByTestId('name-field'), 'Ali Khan');
    await fireEvent.changeText(getByTestId('email-field'), 'ali@test.app');
    await fireEvent.changeText(getByTestId('password-field'), 'secret123');
    await fireEvent.press(getByTestId('create-account-button'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(holder.currentUser?.name).toBe('Ali Khan');
    expect(jest.mocked(router.replace)).toHaveBeenCalledWith('/home');
  });
});
