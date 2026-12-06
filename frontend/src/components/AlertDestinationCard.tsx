import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { DestinationAssessment } from '../services/demo-trips';
import { destinationName } from '../utils/advisory-presentation';
import PredictionLozenge from './PredictionLozenge';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

type AlertDestinationCardProps = {
  destinationId: string;
  assessment: DestinationAssessment;
};

export default function AlertDestinationCard({
  destinationId,
  assessment,
}: AlertDestinationCardProps) {
  return (
    <View
      testID={`alert-destination-${destinationId}`}
      style={[
        styles.card,
        assessment.status === 'alert'
          ? styles.alertCard
          : styles.cautionCard,
      ]}
    >
      <GlassLayer />
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <Ionicons
            name={
              assessment.status === 'alert'
                ? 'alert-circle-outline'
                : 'rainy-outline'
            }
            size={21}
            color={
              assessment.status === 'alert'
                ? theme.colors.danger.icon
                : theme.colors.warning.icon
            }
          />
          <Text style={styles.name}>{destinationName(destinationId)}</Text>
        </View>
        <PredictionLozenge label={assessment.status === 'alert' ? 2 : 1} />
      </View>
      <Text style={styles.reason}>
        {assessment.status === 'alert'
          ? 'Travel could be difficult or unsafe in this area.'
          : 'Weather may disrupt travel here. Leave room to change your plans.'}
      </Text>
      {assessment.evidence.map((evidence, index) => (
        <View
          key={evidence.segment_id ?? `${destinationId}-${index}`}
          style={styles.evidence}
        >
          <Text style={styles.evidenceLabel}>Historical notice excerpt</Text>
          <Text style={styles.evidenceText}>{evidence.text}</Text>
          <Text style={styles.modelLabel}>
            Model screening · {evidence.predicted_label === 2 ? 'Alert (Class 2)' : 'Caution (Class 1)'}
          </Text>
          {evidence.hazard_date_range !== null ? (
            <Text style={styles.evidenceDate}>
              Expected dates: {evidence.hazard_date_range}
            </Text>
          ) : null}
          {evidence.uncertain ? (
            <Text style={styles.uncertainNote}>
              The model classification is uncertain. This historical demo result is not a live warning; check the latest official notice before you travel.
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: GLASS_SURFACE,
    borderRadius: theme.radius.surface,
    borderWidth: 1,
    borderColor: GLASS_RIM,
    overflow: 'hidden',
    padding: theme.spacing.space200,
    gap: theme.spacing.space150,
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  alertCard: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.danger.icon,
  },
  cautionCard: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.warning.icon,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.spacing.space100,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.space100,
    flex: 1,
  },
  name: {
    ...theme.typography.heading,
    color: theme.colors.text,
    flexShrink: 1,
  },
  reason: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
  },
  evidence: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.hairline,
    paddingTop: theme.spacing.space150,
    gap: theme.spacing.space100,
  },
  evidenceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.spacing.space100,
  },
  evidenceLabel: {
    ...theme.typography.label,
    color: theme.colors.textSubtle,
  },
  modelLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
    fontFamily: 'Poppins-Medium',
  },
  evidenceText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
  },
  evidenceDate: {
    ...theme.typography.caption,
    color: theme.colors.textSubtle,
  },
  uncertainNote: {
    ...theme.typography.caption,
    color: theme.colors.warning.text,
  },
});
