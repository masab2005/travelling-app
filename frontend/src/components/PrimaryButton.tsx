import type { StyleProp, ViewStyle } from 'react-native';
import type { Ionicons } from '@expo/vector-icons';
import LiquidButton, { type LiquidButtonSize, type LiquidButtonVariant } from './LiquidButton';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  routeIcon?: boolean;
  iconTestID?: string;
  testID?: string;
  accessibilityLabel?: string;
  variant?: LiquidButtonVariant;
  size?: LiquidButtonSize;
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
  textColor?: string;
  fillColor?: string;
  borderColor?: string;
};

/** Shared app action. The visual treatment comes from LiquidButton so
 * main actions across routes keep one interaction style and accessible API. */
export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  icon,
  routeIcon,
  iconTestID,
  testID,
  accessibilityLabel,
  variant = 'default',
  size = 'default',
  style,
  backgroundColor,
  textColor,
  fillColor,
  borderColor,
}: PrimaryButtonProps) {
  return (
    <LiquidButton
      label={label}
      onPress={onPress}
      disabled={disabled}
      icon={icon}
      routeIcon={routeIcon}
      iconTestID={iconTestID}
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      variant={variant}
      size={size === 'default' ? 'lg' : size}
      backgroundColor={backgroundColor}
      textColor={textColor}
      fillColor={fillColor}
      borderColor={borderColor}
      style={style}
    />
  );
}
