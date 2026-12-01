import { AccessibilityInfo, StyleSheet } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { AuthProvider } from '../../store/AuthContext';
import LoginForm from '../LoginForm';

// In this testing-library version fireEvent is async: every call must
// be awaited, or the state update it triggers has not flushed yet
// when the next line asserts.
describe('LoginForm', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  const renderForm = async () => {
    const onLoggedIn = jest.fn();
    const onCreateAccount = jest.fn();
    // The form reads its accounts from the shared store, so the test
    // renders it inside the provider, seeded from the real bundled
    // accounts file.
    const utils = await render(
      <AuthProvider>
        <LoginForm
          onLoggedIn={onLoggedIn}
          onCreateAccount={onCreateAccount}
        />
      </AuthProvider>,
    );
    return { ...utils, onLoggedIn, onCreateAccount };
  };

  it('renders the logo, heading, fields and button', async () => {
    const { getByTestId, getByText, getByPlaceholderText } =
      await renderForm();
    expect(getByTestId('login-logo')).toBeTruthy();
    expect(getByText('LOG IN')).toBeTruthy();
    expect(getByTestId('email-field')).toBeTruthy();
    expect(getByTestId('password-field')).toBeTruthy();
    expect(getByPlaceholderText('Email')).toBeTruthy();
    expect(getByPlaceholderText('Password')).toBeTruthy();
    // The icons are decorative and hidden from assistive tech, so the
    // queries opt into hidden elements to find them.
    expect(
      getByTestId('email-field-icon', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      getByTestId('password-field-icon', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(getByText('Log in')).toBeTruthy();
    expect(getByText('Forgot password')).toBeTruthy();
    expect(getByText('Create account')).toBeTruthy();
  });

  it('renders the photo background and the card', async () => {
    const { getByTestId } = await renderForm();
    expect(getByTestId('login-background')).toBeTruthy();
    expect(getByTestId('login-card')).toBeTruthy();
  });

  it('straddles the button over the card bottom edge, with narrower fields', async () => {
    const { getByTestId } = await renderForm();
    // The button is 56 tall and overlaps the edge by half its height:
    // a negative top margin of 28, so 28pt sits in the card and 28pt
    // out on the photo, as in the reference. It is 60% of the card
    // width, not edge to edge.
    const button = getByTestId('login-button');
    const buttonStyle = StyleSheet.flatten(button.props.style);
    expect(buttonStyle.marginTop).toBe(-28);
    expect(buttonStyle.width).toBe('60%');
    // The fields are 80% of the card width, centred, as in the
    // reference. The field's parent is the box that carries the width.
    const emailField = getByTestId('email-field');
    const emailBox = emailField.parent;
    expect(emailBox).not.toBeNull();
    const boxStyle = StyleSheet.flatten(emailBox!.props.style);
    expect(boxStyle.width).toBe('80%');
    expect(boxStyle.alignSelf).toBe('center');
  });

  it('shows the error line for wrong details', async () => {
    const { getByTestId, getByText, queryByText } = await renderForm();
    expect(queryByText('Email or password is wrong. Try again.')).toBeNull();
    await fireEvent.changeText(
      getByTestId('email-field'),
      'demo@safesafar.app',
    );
    await fireEvent.changeText(getByTestId('password-field'), 'wrong');
    await fireEvent.press(getByTestId('login-button'));
    expect(getByText('Email or password is wrong. Try again.')).toBeTruthy();
  });

  it('shows the spinner and calls onLoggedIn for correct details', async () => {
    const { getByTestId, onLoggedIn } = await renderForm();
    await fireEvent.changeText(
      getByTestId('email-field'),
      'demo@safesafar.app',
    );
    await fireEvent.changeText(getByTestId('password-field'), 'demo1234');
    await fireEvent.press(getByTestId('login-button'));
    expect(getByTestId('auth-spinner')).toBeTruthy();
    // The checking state keeps the photo behind the card, with the
    // spinner inside the card instead of on the photo.
    expect(getByTestId('login-background')).toBeTruthy();
    expect(getByTestId('login-card')).toBeTruthy();
    // Async advance, not the sync one: the spinner's ring animation
    // schedules frames while timers run, and only the async advance
    // lets the act queue drain between them. The sync advance leaves
    // the queue jammed and the next test's render never mounts.
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(onLoggedIn).toHaveBeenCalledTimes(1);
    expect(onLoggedIn).toHaveBeenCalledWith('demo');
  });

  it('toggles the password between hidden and shown', async () => {
    const { getByTestId, getByText } = await renderForm();
    const field = getByTestId('password-field');
    expect(field.props.secureTextEntry).toBe(true);
    await fireEvent.press(getByTestId('password-toggle'));
    expect(field.props.secureTextEntry).toBe(false);
    expect(getByText('Hide')).toBeTruthy();
  });

  it('keeps the password toggle inside the field on a narrow phone', async () => {
    const { getByTestId } = await renderForm();
    // Seen on the user's phone: the Show toggle sat half outside the
    // password field's right border. The cause is Yoga's automatic
    // minimum size: a flex item cannot shrink below its longest word,
    // so without minWidth 0 the input never gets narrower than
    // "Password" and the toggle, which cannot shrink, is pushed out.
    // The input must be allowed to shrink to nothing (typed text
    // scrolls inside it); the toggle keeps its 48pt touch target
    // and never compresses.
    const field = getByTestId('password-field');
    const fieldStyle = StyleSheet.flatten(field.props.style);
    expect(fieldStyle.minWidth).toBe(0);
    const toggle = getByTestId('password-toggle');
    const toggleStyle = StyleSheet.flatten(toggle.props.style);
    expect(toggleStyle.flexShrink).toBe(0);
    expect(toggleStyle.minWidth).toBe(48);
  });

  it('sends new users to the signup screen', async () => {
    const { getByTestId, onCreateAccount } = await renderForm();
    await fireEvent.press(getByTestId('create-account-link'));
    expect(onCreateAccount).toHaveBeenCalledTimes(1);
  });
});
