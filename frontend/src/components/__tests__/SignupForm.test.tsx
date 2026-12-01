import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import type { RenderResult } from '@testing-library/react-native';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import LoginForm from '../LoginForm';
import SignupForm from '../SignupForm';
import { AuthProvider } from '../../store/AuthContext';

// In this testing-library version fireEvent is async: every call must
// be awaited, or the state update it triggers has not flushed yet
// when the next line asserts.
describe('SignupForm', () => {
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
    const onSignedUp = jest.fn();
    const onBackToLogin = jest.fn();
    const utils = await render(
      <AuthProvider>
        <SignupForm onSignedUp={onSignedUp} onBackToLogin={onBackToLogin} />
      </AuthProvider>,
    );
    return { ...utils, onSignedUp, onBackToLogin };
  };

  const fillValidForm = async (getByTestId: RenderResult['getByTestId']) => {
    await fireEvent.changeText(getByTestId('name-field'), 'New Traveller');
    await fireEvent.changeText(getByTestId('email-field'), 'new@safesafar.app');
    await fireEvent.changeText(getByTestId('password-field'), 'secret1');
  };

  it('renders the logo, heading, fields and button', async () => {
    const { getByTestId, getByText, getByPlaceholderText } =
      await renderForm();
    expect(getByTestId('signup-logo')).toBeTruthy();
    // The heading is caps "CREATE ACCOUNT"; the button keeps the
    // sentence-case "Create account".
    expect(getByText('CREATE ACCOUNT')).toBeTruthy();
    expect(getByText('Create account')).toBeTruthy();
    expect(getByTestId('name-field')).toBeTruthy();
    expect(getByTestId('email-field')).toBeTruthy();
    expect(getByTestId('password-field')).toBeTruthy();
    expect(getByPlaceholderText('Full name')).toBeTruthy();
    expect(getByPlaceholderText('Email')).toBeTruthy();
    expect(getByPlaceholderText('Password')).toBeTruthy();
    // The icons are decorative and hidden from assistive tech, so the
    // queries opt into hidden elements to find them.
    expect(
      getByTestId('name-field-icon', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      getByTestId('email-field-icon', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      getByTestId('password-field-icon', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(getByTestId('create-account-button')).toBeTruthy();
    expect(getByText('Log in')).toBeTruthy();
  });

  it('renders the photo background and the card', async () => {
    const { getByTestId } = await renderForm();
    expect(getByTestId('signup-background')).toBeTruthy();
    expect(getByTestId('signup-card')).toBeTruthy();
  });

  it('straddles the button over the card bottom edge, with narrower fields', async () => {
    const { getByTestId } = await renderForm();
    // The button is 56 tall and overlaps the edge by half its height:
    // a negative top margin of 28, so 28pt sits in the card and 28pt
    // out on the photo, as in the reference. It is 60% of the card
    // width, not edge to edge.
    const button = getByTestId('create-account-button');
    const buttonStyle = StyleSheet.flatten(button.props.style);
    expect(buttonStyle.marginTop).toBe(-28);
    expect(buttonStyle.width).toBe('60%');
    // The fields are 80% of the card width, centred, as in the
    // reference. The field's parent is the box that carries the width.
    const nameField = getByTestId('name-field');
    const nameBox = nameField.parent;
    expect(nameBox).not.toBeNull();
    const boxStyle = StyleSheet.flatten(nameBox!.props.style);
    expect(boxStyle.width).toBe('80%');
    expect(boxStyle.alignSelf).toBe('center');
  });

  it('shows an error under each empty field', async () => {
    const { getByTestId, getByText } = await renderForm();
    await fireEvent.press(getByTestId('create-account-button'));
    expect(getByText('Enter your full name.')).toBeTruthy();
    expect(getByText('Enter your email address.')).toBeTruthy();
    expect(getByText('Enter a password.')).toBeTruthy();
  });

  it('clears a field error when the field is edited', async () => {
    const { getByTestId, getByText, queryByText } = await renderForm();
    await fireEvent.press(getByTestId('create-account-button'));
    expect(getByText('Enter your full name.')).toBeTruthy();
    await fireEvent.changeText(getByTestId('name-field'), 'New Traveller');
    expect(queryByText('Enter your full name.')).toBeNull();
    expect(getByText('Enter your email address.')).toBeTruthy();
  });

  it('shows the email error for a bad email', async () => {
    const { getByTestId, getByText } = await renderForm();
    await fireEvent.changeText(getByTestId('name-field'), 'New Traveller');
    await fireEvent.changeText(getByTestId('email-field'), 'not-an-email');
    await fireEvent.changeText(getByTestId('password-field'), 'secret1');
    await fireEvent.press(getByTestId('create-account-button'));
    expect(
      getByText('That email does not look right. Check it and try again.'),
    ).toBeTruthy();
  });

  it('shows the duplicate error for an existing email', async () => {
    const { getByTestId, getByText } = await renderForm();
    await fireEvent.changeText(getByTestId('name-field'), 'Someone Else');
    await fireEvent.changeText(
      getByTestId('email-field'),
      'demo@safesafar.app',
    );
    await fireEvent.changeText(getByTestId('password-field'), 'secret1');
    await fireEvent.press(getByTestId('create-account-button'));
    expect(
      getByText('An account with this email already exists. Log in instead.'),
    ).toBeTruthy();
  });

  it('shows the spinner and calls onSignedUp for valid details', async () => {
    const { getByTestId, onSignedUp } = await renderForm();
    await fillValidForm(getByTestId);
    await fireEvent.press(getByTestId('create-account-button'));
    expect(getByTestId('auth-spinner')).toBeTruthy();
    // The creating state keeps the photo behind the card, with the
    // spinner inside the card instead of on the photo.
    expect(getByTestId('signup-background')).toBeTruthy();
    expect(getByTestId('signup-card')).toBeTruthy();
    // Async advance, not the sync one: the spinner's ring animation
    // schedules frames while timers run, and only the async advance
    // lets the act queue drain between them.
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(onSignedUp).toHaveBeenCalledTimes(1);
    expect(typeof onSignedUp.mock.calls[0][0]).toBe('string');
  });

  it('sends existing users back to login', async () => {
    const { getByTestId, onBackToLogin } = await renderForm();
    await fireEvent.press(getByTestId('back-to-login-link'));
    expect(onBackToLogin).toHaveBeenCalledTimes(1);
  });
});

describe('signup then login', () => {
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

  it('a new account can then log in', async () => {
    const onSignedUp = jest.fn();
    const onLoggedIn = jest.fn();

    // A tiny two-screen flow inside one provider, so the account
    // created by signup is the same list the login screen checks.
    function SignupThenLogin() {
      const [screen, setScreen] = useState<'signup' | 'login' | 'done'>(
        'signup',
      );
      const [signedUpId, setSignedUpId] = useState('');
      const [loggedInId, setLoggedInId] = useState('');
      if (screen === 'signup') {
        return (
          <SignupForm
            onSignedUp={(id) => {
              onSignedUp(id);
              setSignedUpId(id);
              setScreen('login');
            }}
            onBackToLogin={() => setScreen('login')}
          />
        );
      }
      if (screen === 'login') {
        return (
          <LoginForm
            onLoggedIn={(id) => {
              onLoggedIn(id);
              setLoggedInId(id);
              setScreen('done');
            }}
            onCreateAccount={() => setScreen('signup')}
          />
        );
      }
      return <Text>{`signed up ${signedUpId} logged in ${loggedInId}`}</Text>;
    }

    const { getByTestId, getByText } = await render(
      <AuthProvider>
        <SignupThenLogin />
      </AuthProvider>,
    );

    await fireEvent.changeText(getByTestId('name-field'), 'New Traveller');
    await fireEvent.changeText(getByTestId('email-field'), 'new@safesafar.app');
    await fireEvent.changeText(getByTestId('password-field'), 'secret1');
    await fireEvent.press(getByTestId('create-account-button'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(onSignedUp).toHaveBeenCalledTimes(1);
    const newId = onSignedUp.mock.calls[0][0] as string;

    // The login screen now shows, against the same shared list.
    expect(getByText('LOG IN')).toBeTruthy();
    await fireEvent.changeText(getByTestId('email-field'), 'new@safesafar.app');
    await fireEvent.changeText(getByTestId('password-field'), 'secret1');
    await fireEvent.press(getByTestId('login-button'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    expect(onLoggedIn).toHaveBeenCalledTimes(1);
    expect(onLoggedIn).toHaveBeenCalledWith(newId);
    expect(getByText(`signed up ${newId} logged in ${newId}`)).toBeTruthy();
  });
});
