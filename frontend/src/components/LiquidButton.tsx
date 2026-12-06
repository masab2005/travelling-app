import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

export type LiquidButtonVariant = 'default' | 'dark' | 'destructive' | 'accent';
export type LiquidButtonSize = 'sm' | 'default' | 'lg';

type Props = {
  label: string;
  onPress: () => void;
  variant?: LiquidButtonVariant;
  size?: LiquidButtonSize;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  routeIcon?: boolean;
  iconTestID?: string;
  iconPosition?: 'leading' | 'trailing';
  testID?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  fillColor?: string;
  textColor?: string;
  activeTextColor?: string;
  borderColor?: string;
  backgroundColor?: string;
  focusColor?: string;
  labelFontSize?: number;
  labelLineHeight?: number;
};

const PALETTES: Record<LiquidButtonVariant, { fill: string; text: string; activeText: string; border: string; background: string }> = {
  default: { fill: theme.colors.brandPressed, text: theme.colors.textInverse, activeText: theme.colors.textInverse, border: theme.colors.backgroundBrandBold, background: theme.colors.backgroundBrandBold },
  dark: { fill: theme.colors.brandPressed, text: theme.colors.textInverse, activeText: theme.colors.textInverse, border: theme.colors.backgroundBrandBold, background: theme.colors.backgroundBrandBold },
  destructive: { fill: theme.colors.danger.border, text: theme.colors.textInverse, activeText: theme.colors.textInverse, border: theme.colors.danger.backgroundBold, background: theme.colors.danger.backgroundBold },
  accent: { fill: theme.colors.brandPressed, text: theme.colors.textInverse, activeText: theme.colors.textInverse, border: theme.colors.brand, background: theme.colors.brand },
};

const SIZE_STYLES: Record<LiquidButtonSize, { minHeight: number; paddingHorizontal: number; fontSize: number; lineHeight: number; gap: number }> = {
  sm: { minHeight: 44, paddingHorizontal: 16, fontSize: 12, lineHeight: 16, gap: 6 },
  default: { minHeight: 48, paddingHorizontal: 20, fontSize: 16, lineHeight: 21, gap: 8 },
  lg: { minHeight: 56, paddingHorizontal: 36, fontSize: 16, lineHeight: 22, gap: 10 },
};

/**
 * React Native version of the outlined liquid-ink button. Native platforms
 * don't expose CSS feTurbulence/feDisplacementMap, so the fill is rendered as
 * a clipped, expanding circular wave with an outline ripple. The variant,
 * sizing, press, focus, disabled and reduced-motion behavior mirror the web
 * reference while remaining usable in Expo Go and on React Native Web.
 */
export default function LiquidButton({
  label,
  onPress,
  variant = 'default',
  size = 'default',
  disabled = false,
  icon,
  routeIcon = false,
  iconTestID,
  iconPosition = 'leading',
  testID,
  accessibilityLabel,
  style,
  fillColor,
  textColor,
  activeTextColor,
  borderColor,
  backgroundColor,
  focusColor,
  labelFontSize,
  labelLineHeight,
}: Props) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [active, setActive] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [fillProgress] = useState(() => new Animated.Value(0));
  const [rippleProgress] = useState(() => new Animated.Value(0));
  const colors = PALETTES[variant];
  const sizeStyle = SIZE_STYLES[size];
  const fill = fillColor ?? colors.fill;
  const baseText = textColor ?? colors.text;
  const inverseText = activeTextColor ?? colors.activeText;
  const stroke = borderColor ?? colors.border;
  const background = backgroundColor ?? colors.background;
  const focusStroke = focusColor ?? stroke;
  const liquidActive = active || hovered || focused;
  const diameter = Math.max(layout.width, layout.height) * 2.4;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => { if (mounted) setReducedMotion(enabled); })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const animateFill = (show: boolean) => {
    if (reducedMotion) {
      fillProgress.setValue(show ? 1 : 0);
      rippleProgress.setValue(show ? 1 : 0);
      return;
    }
    Animated.timing(fillProgress, {
      toValue: show ? 1 : 0,
      duration: show ? 280 : 200,
      useNativeDriver: true,
    }).start();
    if (show) {
      rippleProgress.setValue(0);
      Animated.timing(rippleProgress, {
        toValue: 1,
        duration: 520,
        useNativeDriver: true,
      }).start();
    }
  };

  const startFill = (event?: GestureResponderEvent) => {
    if (disabled) return;
    if (event) {
      setOrigin({
        x: event.nativeEvent.locationX,
        y: event.nativeEvent.locationY,
      });
    } else {
      setOrigin({ x: layout.width / 2, y: layout.height / 2 });
    }
    setActive(true);
    animateFill(true);
  };

  const stopFill = () => {
    setActive(false);
    if (!hovered && !focused) animateFill(false);
  };

  const focusIn = () => {
    setFocused(true);
    setOrigin({ x: layout.width / 2, y: layout.height / 2 });
    animateFill(true);
  };

  const focusOut = () => {
    setFocused(false);
    if (!hovered) animateFill(false);
  };

  const hoverIn = () => {
    setHovered(true);
    setOrigin({ x: layout.width / 2, y: layout.height / 2 });
    animateFill(true);
  };

  const hoverOut = () => {
    setHovered(false);
    if (!focused && !active) animateFill(false);
  };

  const fillScale = fillProgress.interpolate({ inputRange: [0, 1], outputRange: [0.08, 1] });
  const fillOpacity = fillProgress.interpolate({ inputRange: [0, 0.08, 1], outputRange: [0, 1, 1] });
  const rippleScale = rippleProgress.interpolate({ inputRange: [0, 1], outputRange: [0.25, Math.max(1, diameter / 20)] });
  const rippleOpacity = rippleProgress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.85, 0] });

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onLayout={(event) => setLayout(event.nativeEvent.layout)}
      onPressIn={startFill}
      onPressOut={stopFill}
      onFocus={focusIn}
      onBlur={focusOut}
      onHoverIn={hoverIn}
      onHoverOut={hoverOut}
      style={[
        styles.button,
        {
          minHeight: sizeStyle.minHeight,
          paddingHorizontal: sizeStyle.paddingHorizontal,
          borderColor: stroke,
          backgroundColor: background,
          opacity: disabled ? 0.5 : 1,
        },
        focused ? [styles.focused, { borderColor: focusStroke }] : null,
        hovered && !disabled ? styles.hovered : null,
        active && !disabled ? styles.active : null,
        style,
      ]}
    >
      {diameter > 0 ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.fill,
              {
                width: diameter,
                height: diameter,
                borderRadius: diameter / 2,
                left: origin.x - diameter / 2,
                top: origin.y - diameter / 2,
                backgroundColor: fill,
                opacity: fillOpacity,
                transform: [{ scale: fillScale }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.ripple,
              {
                left: origin.x - 10,
                top: origin.y - 10,
                borderColor: inverseText,
                opacity: rippleOpacity,
                transform: [{ scale: rippleScale }],
              },
            ]}
          />
        </>
      ) : null}
      {routeIcon && iconPosition === 'leading' ? (
        <View testID={iconTestID} accessibilityLabel="Font Awesome solid route icon">
          <FontAwesome5
            name="route"
            solid
            size={size === 'sm' ? 15 : size === 'lg' ? 20 : 17}
            color={liquidActive ? inverseText : baseText}
          />
        </View>
      ) : icon && iconPosition === 'leading' ? (
        <Ionicons
          testID={iconTestID}
          name={icon}
          size={size === 'sm' ? 15 : size === 'lg' ? 20 : 17}
          color={liquidActive ? inverseText : baseText}
        />
      ) : null}
      <Text
        style={[
          styles.label,
          { color: liquidActive ? inverseText : baseText, fontSize: labelFontSize ?? sizeStyle.fontSize, lineHeight: labelLineHeight ?? sizeStyle.lineHeight },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {routeIcon && iconPosition === 'trailing' ? (
        <FontAwesome5
          testID={iconTestID}
          name="route"
          solid
          size={size === 'sm' ? 15 : size === 'lg' ? 20 : 17}
          color={liquidActive ? inverseText : baseText}
        />
      ) : icon && iconPosition === 'trailing' ? (
        <Ionicons
          testID={iconTestID}
          name={icon}
          size={size === 'sm' ? 15 : size === 'lg' ? 20 : 17}
          color={liquidActive ? inverseText : baseText}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    borderWidth: 1.5,
    borderRadius: 999,
    backgroundColor: 'transparent',
    gap: 8,
    minWidth: 44,
  },
  fill: { position: 'absolute' },
  ripple: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderRadius: 10,
  },
  label: {
    fontFamily: 'Poppins-Medium',
    fontWeight: '500',
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  focused: { borderColor: '#615FFF', borderWidth: 2 },
  hovered: {
    transform: [{ translateY: -2 }],
    shadowColor: '#000000',
    shadowOpacity: 0.24,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  active: { transform: [{ scale: 0.96 }, { translateY: 0 }] },
});
