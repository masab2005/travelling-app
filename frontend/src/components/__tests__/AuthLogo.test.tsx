import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { describe, expect, it } from '@jest/globals';
import AuthLogo from '../AuthLogo';

// The title-area logo: the blue PinPeak mark with a transparent
// background, rendered directly on the photo with no white tile or
// card around it, not the all-white logo.
describe('AuthLogo', () => {
  it('renders the blue mark directly, with no tile around it', async () => {
    const { getByTestId } = await render(<AuthLogo testID="auth-logo" />);
    const mark = getByTestId('auth-logo');
    const style = StyleSheet.flatten(mark.props.style);
    expect(style.width).toBe(104);
    expect(style.height).toBe(104);
    expect(style.backgroundColor).toBeUndefined();
    expect(style.borderRadius).toBeUndefined();
    expect(mark.props.accessibilityLabel).toBe('SafeSafar logo');
  });
});
