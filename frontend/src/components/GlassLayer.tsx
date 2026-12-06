import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import {
  GLASS_BLUR_INTENSITY,
  GLASS_BLUR_TINT,
  GLASS_HIGHLIGHT,
  GLASS_WASH,
} from '../theme/glass';

/** Decorative frosted overlay; place first inside a rounded card. */
export default function GlassLayer() {
  return (
    <>
      <BlurView
        pointerEvents="none"
        intensity={GLASS_BLUR_INTENSITY}
        tint={GLASS_BLUR_TINT}
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={[StyleSheet.absoluteFill, { backgroundColor: GLASS_WASH }]}
      />
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={[styles.highlight, { backgroundColor: GLASS_HIGHLIGHT }]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
});
