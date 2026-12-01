import { Image, StyleSheet } from 'react-native';
import { theme } from '../theme';

// The title-area logo, used by the login and signup screens in all
// three of their states: the original blue PinPeak mark rendered
// directly on the photo, with no white tile or card around it. The
// mark image has a transparent background (assets/images/logo-mark.png),
// made from the source mark by flood-filling the outer white to
// transparent; the white circle inside the pin stays white, so the
// mark reads on the darkened sky. The design has blue in it, so the
// mark keeps its brand blue; the all-white logo (logo-white.png) is
// not used here and can be removed from the repo. The image carries
// the accessible name itself, so the logo is announced once.
type AuthLogoProps = {
  testID: string;
};

export default function AuthLogo({ testID }: AuthLogoProps) {
  return (
    <Image
      testID={testID}
      source={require('../../assets/images/logo-mark.png')}
      style={styles.mark}
      accessibilityRole="image"
      accessibilityLabel="SafeSafar logo"
    />
  );
}

const styles = StyleSheet.create({
  mark: {
    width: theme.auth.logoMarkSize,
    height: theme.auth.logoMarkSize,
    alignSelf: 'center',
    marginBottom: theme.spacing.space400,
  },
});
