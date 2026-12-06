import { fireEvent, render } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import LiquidButton from '../LiquidButton';
import { theme } from '../../theme';

describe('LiquidButton', () => {
  it('keeps the supplied app palette and touch size while exposing button semantics', async () => {
    const onPress = jest.fn();
    const { getByTestId } = await render(
      <LiquidButton
        testID="liquid-primary"
        label="Plan a trip"
        onPress={onPress}
        size="lg"
        backgroundColor={theme.colors.backgroundBrandBold}
        textColor={theme.colors.textInverse}
        borderColor={theme.colors.backgroundBrandBold}
      />,
    );
    const button = getByTestId('liquid-primary');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityState).toEqual({ disabled: false });
    expect(button).toHaveStyle({
      backgroundColor: theme.colors.backgroundBrandBold,
      borderColor: theme.colors.backgroundBrandBold,
      minHeight: 56,
    });

    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps disabled actions inaccessible to press and exposes disabled state', async () => {
    const onPress = jest.fn();
    const { getByTestId } = await render(
      <LiquidButton
        testID="liquid-disabled"
        label="Next"
        onPress={onPress}
        disabled
      />,
    );
    const button = getByTestId('liquid-disabled');
    expect(button.props.accessibilityState).toEqual({ disabled: true });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
