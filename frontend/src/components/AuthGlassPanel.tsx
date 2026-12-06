import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { theme } from '../theme';

type Props = {
  testID: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Frosted Vitra-inspired glass panel, adapted for the Expo auth forms. */
export default function AuthGlassPanel({ testID, children, style }: Props) {
  return (
    <View testID={testID} style={[styles.panel, style]}>
      <BlurView
        intensity={40}
        tint="dark"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View pointerEvents="none" style={styles.glassWash} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    backgroundColor: 'rgba(10, 12, 16, 0.30)',
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 22 },
    elevation: 10,
  },
  glassWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.055)',
  },
  content: { padding: theme.auth.cardPadding },
});
