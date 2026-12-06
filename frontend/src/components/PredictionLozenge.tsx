import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

export default function PredictionLozenge({ label }: { label: 1 | 2 }) {
  const isAlert = label === 2;
  const role = isAlert ? theme.colors.danger : theme.colors.warning;
  return (
    <View
      style={[styles.container, { backgroundColor: role.background, borderColor: role.border }]}
      accessibilityLabel={isAlert ? 'Alert, Class 2' : 'Caution, Class 1'}
    >
      <Ionicons
        name={isAlert ? 'alert-circle-outline' : 'warning-outline'}
        size={14}
        color={role.icon}
      />
      <Text style={[styles.label, { color: role.textBolder }]}>
        {isAlert ? 'Alert · Class 2' : 'Caution · Class 1'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 28,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: { ...theme.typography.caption, fontFamily: 'Poppins-Medium' },
});
