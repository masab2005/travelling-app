import { useEffect } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

// A bottom sheet: the way this app asks for a choice from a list.
// It slides up over the page on a dimmed backdrop, holds the list in
// a white rounded panel, and closes on a picked row, the backdrop or
// the close button. This replaces the old inline dropdown, which
// expanded in place and pushed the rest of the form down, which is
// the pattern that made the setup screens feel dated.
//
// Built on React Native's own Modal, so it needs no new package. The
// sheet rises with a short transform animation, and with reduced
// motion it simply appears. The title is a header for assistive tech,
// and the sheet announces itself as a dialog.
type BottomSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  testID?: string;
};

const WINDOW_HEIGHT = Dimensions.get('window').height;

export default function BottomSheet({
  visible,
  title,
  onClose,
  children,
  testID,
}: BottomSheetProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(visible ? 1 : 0, {
      duration: reduceMotion ? 0 : theme.motion.duration.long,
    });
  }, [visible, progress, reduceMotion]);

  // Transform only, never opacity: a sheet that fades from 0 is a
  // sheet whose contents are invisible for a frame, and screen
  // readers and automated queries treat opacity 0 as hidden. The
  // rise is enough to read as motion on its own.
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 40 }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          testID="sheet-backdrop"
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={styles.backdrop}
        />
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <GlassLayer />
          <SafeAreaView edges={['bottom']}>
            <View
              testID={testID}
              style={styles.grabberWrap}
              accessibilityViewIsModal
              accessibilityRole="none"
            >
              <View style={styles.grabber} />
            </View>
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              <Pressable
                testID="sheet-close"
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={theme.colors.text}
                />
              </Pressable>
            </View>
            {children}
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.blanket,
    opacity: 0.42,
  },
  // The sheet is the widest, roundest surface in the app: it is the
  // topmost thing on screen, so it gets the overlay shadow.
  sheet: {
    maxHeight: WINDOW_HEIGHT * theme.wizard.sheetMaxHeightRatio,
    backgroundColor: GLASS_SURFACE,
    borderTopColor: GLASS_RIM,
    borderTopWidth: 1,
    borderTopLeftRadius: theme.radius.surface,
    borderTopRightRadius: theme.radius.surface,
    overflow: 'hidden',
    shadowColor: theme.elevation.overlay.color,
    shadowOpacity: theme.elevation.overlay.opacity,
    shadowRadius: theme.elevation.overlay.radius,
    shadowOffset: { width: 0, height: -theme.elevation.overlay.offsetY },
    elevation: theme.elevation.overlay.elevation,
  },
  grabberWrap: {
    alignItems: 'center',
    paddingTop: theme.spacing.space150,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.borderStrong,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.space300,
    paddingTop: theme.spacing.space150,
    paddingBottom: theme.spacing.space100,
  },
  title: {
    ...theme.typography.heading,
    color: theme.colors.text,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
