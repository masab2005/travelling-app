import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
} from 'react-native';
import { theme } from '../theme';
import TravelWallpaper from './TravelWallpaper';

// The logo mark, shown on its own. No text, no tagline: the mark is the
// brand, and the splash lasts about a second.
const LOGO_SIZE = 160;

// Timings, in milliseconds. Entrance is ease-out, exit is ease-in and
// faster, per DESIGN.md motion. Total is about 1.2 seconds.
const ENTER_DURATION = 500;
const HOLD_DURATION = 300;
const EXIT_DURATION = 300;
const REDUCED_MOTION_DELAY = 150;

type SplashScreenProps = {
  onFinish: () => void;
};

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  // Lazy state initialisers, not useRef(...).current: reading a ref
  // during render is an error under the React 19 hooks rules, and these
  // values only need a stable identity for the life of the mount.
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.9));
  const [logoDrop] = useState(() => new Animated.Value(12));
  const [screenOpacity] = useState(() => new Animated.Value(1));
  const finishedRef = useRef(false);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = useCallback(() => {
    if (!finishedRef.current) {
      finishedRef.current = true;
      onFinish();
    }
  }, [onFinish]);

  useEffect(() => {
    let cancelled = false;

    const runEntrance = () => {
      animationRef.current = Animated.sequence([
        Animated.parallel([
          Animated.timing(logoOpacity, {
            toValue: 1,
            duration: ENTER_DURATION,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(logoScale, {
            toValue: 1,
            duration: ENTER_DURATION,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(logoDrop, {
            toValue: 0,
            duration: ENTER_DURATION,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(HOLD_DURATION),
        Animated.timing(screenOpacity, {
          toValue: 0,
          duration: EXIT_DURATION,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]);
      animationRef.current.start(({ finished }) => {
        if (finished && !cancelled) {
          finish();
        }
      });
    };

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (cancelled) {
          return;
        }
        if (reduceMotion) {
          // Reduced motion: show the mark still and move on promptly.
          logoOpacity.setValue(1);
          logoScale.setValue(1);
          logoDrop.setValue(0);
          timerRef.current = setTimeout(finish, REDUCED_MOTION_DELAY);
        } else {
          runEntrance();
        }
      })
      .catch(() => {
        // If the setting cannot be read, animate rather than stall.
        if (!cancelled) {
          runEntrance();
        }
      });

    return () => {
      cancelled = true;
      animationRef.current?.stop();
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, [finish, logoDrop, logoOpacity, logoScale, screenOpacity]);

  return (
    <Animated.View
      testID="splash-screen"
      style={[styles.container, { opacity: screenOpacity }]}
    >
      <TravelWallpaper />
      <Animated.View
        style={{
          opacity: logoOpacity,
          transform: [{ scale: logoScale }, { translateY: logoDrop }],
        }}
      >
        <Image
          testID="splash-logo"
          source={require('../../assets/images/logo.png')}
          style={styles.logo}
          accessibilityRole="image"
          accessibilityLabel="SafeSafar logo"
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.canvas,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
});
