import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

export default function BrandHeader() {
  return (
    <View style={styles.container} accessibilityRole="header">
      <View style={styles.brandGroup}>
        <Image
          source={require('../../assets/images/logo-mark.png')}
          style={styles.mark}
          accessibilityLabel="SafeSafar logo"
          accessibilityRole="image"
        />
        <Text style={styles.wordmark}>
          <Text style={styles.safe}>Safe</Text>
          <Text style={styles.safar}>Safar</Text>
        </Text>
      </View>
      <View style={styles.mode} accessibilityLabel="Demo mode">
        <Ionicons
          name="information-circle-outline"
          size={14}
          color={theme.colors.information.text}
        />
        <Text style={styles.modeText}>Demo mode</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 64,
    paddingHorizontal: theme.home.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.canvas,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  brandGroup: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mark: { width: 27, height: 27 },
  wordmark: { fontFamily: 'Poppins-SemiBold', fontSize: 19, lineHeight: 26 },
  safe: { color: theme.colors.text },
  safar: { color: theme.colors.brand },
  mode: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.information.border,
    backgroundColor: theme.colors.information.background,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modeText: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontFamily: 'Poppins-Medium',
  },
});
