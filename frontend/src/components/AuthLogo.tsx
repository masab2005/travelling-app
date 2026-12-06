import { Image, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

type AuthLogoProps = { testID: string };

export default function AuthLogo({ testID }: AuthLogoProps) {
  return (
    <View style={styles.lockup}>
      <Image
        testID={testID}
        source={require('../../assets/images/logo-mark.png')}
        style={styles.mark}
        accessibilityRole="image"
        accessibilityLabel="SafeSafar logo"
      />
      <Text style={styles.wordmark} accessibilityRole="header">
        <Text style={styles.safe}>Safe</Text>
        <Text style={styles.safar}>Safar</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: {
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: theme.spacing.space300,
  },
  mark: {
    width: theme.auth.logoMarkSize,
    height: theme.auth.logoMarkSize,
  },
  wordmark: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 21,
    lineHeight: 28,
    letterSpacing: -0.25,
    marginTop: theme.spacing.space050,
  },
  safe: { color: theme.colors.textInverse },
  safar: { color: '#F0A58F' },
});
