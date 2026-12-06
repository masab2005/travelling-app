import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import TravelWallpaper from './TravelWallpaper';

// Hunza photo backdrop with a restrained dark wash. The translucent
// auth panel blurs the scenery beneath it; labels and inputs keep their
// own contrast rather than relying on the photo. The image is decorative
// and hidden from assistive technology.
// ImageBackground is deprecated in this React Native version, so this
// is a View with an absolutely positioned Image instead, which is the
// replacement the deprecation message itself points to.
const SCRIM_OPACITY = 0.45;

type LoginBackgroundProps = {
  children: ReactNode;
};

export default function LoginBackground({ children }: LoginBackgroundProps) {
  return (
    <View testID="login-background" style={styles.background}>
      <Image
        source={require('../../assets/images/login-background.jpg')}
        resizeMode="cover"
        style={styles.photo}
        importantForAccessibility="no"
        accessibilityElementsHidden
      />
      <View style={styles.scrim} />
      <TravelWallpaper patternId="login-travel-doodles" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  photo: {
    ...StyleSheet.absoluteFill,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.blanket,
    opacity: SCRIM_OPACITY,
  },
});
