import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import { theme } from '../theme';

// The PinPeak mark with a thin ring turning around it, in brand blue.
// Shown after a correct login while the app opens. With reduced motion
// the ring stays still: the mark alone is the loading state.
const RING_SIZE = 96;
const LOGO_SIZE = 56;
const SPIN_DURATION = 1000;

export default function AuthSpinner() {
  const [spin] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!cancelled) {
          setReduceMotion(enabled);
        }
      })
      .catch(() => {
        // If the setting cannot be read, animate rather than stall.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: SPIN_DURATION,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [reduceMotion, spin]);

  const rotation = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View
      testID="auth-spinner"
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
    >
      <Animated.View
        style={[styles.ring, { transform: [{ rotate: rotation }] }]}
      />
      <Image
        testID="auth-spinner-logo"
        source={require('../../assets/images/logo.png')}
        style={styles.logo}
        accessibilityRole="image"
        accessibilityLabel="SafeSafar logo"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: theme.radius.full,
    borderWidth: 2,
    borderColor: theme.colors.hairline,
    borderTopColor: theme.colors.brand,
  },
  logo: {
    position: 'absolute',
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    left: (RING_SIZE - LOGO_SIZE) / 2,
    top: (RING_SIZE - LOGO_SIZE) / 2,
  },
});
