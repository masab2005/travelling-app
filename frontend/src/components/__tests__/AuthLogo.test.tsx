import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { describe, expect, it } from '@jest/globals';
import AuthLogo from '../AuthLogo';

// The title-area brand lockup combines the transparent SafeSafar mark
// with the readable wordmark, directly over the photo without a tile.
describe('AuthLogo', () => {
  it('renders the transparent mark with a visible SafeSafar wordmark', async () => {
    const { getByTestId, getByText } = await render(<AuthLogo testID="auth-logo" />);
    const mark = getByTestId('auth-logo');
    const style = StyleSheet.flatten(mark.props.style);
    expect(style.width).toBe(76);
    expect(style.height).toBe(76);
    expect(style.backgroundColor).toBeUndefined();
    expect(style.borderRadius).toBeUndefined();
    expect(mark.props.accessibilityLabel).toBe('SafeSafar logo');
    expect(getByText('SafeSafar')).toBeTruthy();
  });
});
