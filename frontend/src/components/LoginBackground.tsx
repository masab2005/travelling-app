import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { theme } from '../theme';
import TravelWallpaper from './TravelWallpaper';

// The login screen's photo backdrop: the Hunza Valley from Eagle's
// Nest, with a wash over it. The wash is at 0.45: enough for the
// white link below the card to hold contrast, light enough that the
// photo still reads as a mountain valley rather than a dark room.
// Everything readable lives in the white card, so the photo never
// has to carry text on its own. The photo is decorative,
// so it is hidden from assistive tech.
// No text ever sits on the photo itself except the white link below
// the card, as in the reference: everything readable lives in the
// opaque white card, so contrast is the same token pairs as the
// plain screen. That is the whole point of the scrim-and-card
// pattern: the background can be any photo and the text still holds
// 4.5:1.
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
