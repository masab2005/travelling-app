import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import TravelWallpaper from './TravelWallpaper';

// Lake Saiful Muluk near Naran, with a moderate dark wash for the
// translucent glass form and its light text. The scenery remains visible
// through the panel and around it; the image is decorative and hidden
// from assistive technology.
// ImageBackground is deprecated in this React Native version, so this
// is a View with an absolutely positioned Image instead, which is the
// replacement the deprecation message itself points to.
const SCRIM_OPACITY = 0.45;

type SignupBackgroundProps = {
  children: ReactNode;
};

export default function SignupBackground({ children }: SignupBackgroundProps) {
  return (
    <View testID="signup-background" style={styles.background}>
      <Image
        source={require('../../assets/images/signup-background.jpg')}
        resizeMode="cover"
        style={styles.photo}
        importantForAccessibility="no"
        accessibilityElementsHidden
      />
      <View style={styles.scrim} />
      <TravelWallpaper patternId="signup-travel-doodles" />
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
