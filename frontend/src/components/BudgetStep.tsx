import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../theme';
import {
  BUDGET_MAX_PKR,
  BUDGET_MIN_PKR,
} from '../types/trip-setup';
import { formatPkr, perDayPkr } from '../utils/budget';
import TravelersCounter from './TravelersCounter';
import { GLASS_RIM, GLASS_SURFACE } from '../theme/glass';
import GlassLayer from './GlassLayer';

// Setup step 5: the trip budget is entered directly in PKR and
// traveller count is adjusted with the centered +/- control.
type BudgetStepProps = {
  budgetPkr: number;
  travelers: number;
  startDate: string | null;
  endDate: string | null;
  onBudgetChange: (budgetPkr: number) => void;
  onTravelersChange: (travelers: number) => void;
};

export default function BudgetStep({
  budgetPkr,
  travelers,
  startDate,
  endDate,
  onBudgetChange,
  onTravelersChange,
}: BudgetStepProps) {
  const [draftBudget, setDraftBudget] = useState(String(budgetPkr));
  const [budgetFocused, setBudgetFocused] = useState(false);
  const perDay = perDayPkr(budgetPkr, startDate, endDate);


  const handleBudgetChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 6);
    setDraftBudget(digits);
    if (digits.length === 0) return;

    const parsed = Number(digits);
    if (parsed >= BUDGET_MIN_PKR && parsed <= BUDGET_MAX_PKR) {
      onBudgetChange(parsed);
    }
  };

  const commitBudget = () => {
    if (draftBudget.length === 0) {
      setDraftBudget(String(budgetPkr));
      setBudgetFocused(false);
      return;
    }
    const normalized = Math.min(
      BUDGET_MAX_PKR,
      Math.max(BUDGET_MIN_PKR, Number(draftBudget)),
    );
    onBudgetChange(normalized);
    setDraftBudget(String(normalized));
    setBudgetFocused(false);
  };

  return (
    <View>
      <View style={styles.totalBlock}>
        <GlassLayer />
        <Text style={styles.totalLabel}>Total budget</Text>
        <View style={styles.inputRow}>
          <Text style={styles.currency}>PKR</Text>
          <TextInput
            testID="budget-input"
            accessibilityLabel="Total trip budget in Pakistani rupees"
            accessibilityHint={`Enter an amount from ${formatPkr(BUDGET_MIN_PKR)} to ${formatPkr(BUDGET_MAX_PKR)} rupees`}
            style={styles.input}
            value={
              budgetFocused ? draftBudget : formatPkr(Number(draftBudget))
            }
            onChangeText={handleBudgetChange}
            onFocus={() => setBudgetFocused(true)}
            onBlur={commitBudget}
            keyboardType="number-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={6}
          />
        </View>
        <Text style={styles.rangeHint}>
          Enter PKR {formatPkr(BUDGET_MIN_PKR)}–{formatPkr(BUDGET_MAX_PKR)}
        </Text>
        {perDay !== null ? (
          <Text testID="budget-per-day" style={styles.perDay}>
            {`About PKR ${formatPkr(perDay)} per day`}
          </Text>
        ) : null}
      </View>
      <Text style={styles.label}>Travelers</Text>
      <TravelersCounter
        travelers={travelers}
        onTravelersChange={onTravelersChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  totalBlock: {
    backgroundColor: GLASS_SURFACE,
    borderColor: GLASS_RIM,
    borderWidth: 1,
    borderRadius: theme.radius.surface,
    overflow: 'hidden',
    padding: theme.spacing.space300,
    marginBottom: theme.spacing.space200,
    alignItems: 'center',
    shadowColor: theme.elevation.card.color,
    shadowOpacity: theme.elevation.card.opacity,
    shadowRadius: theme.elevation.card.radius,
    shadowOffset: { width: 0, height: theme.elevation.card.offsetY },
    elevation: theme.elevation.card.elevation,
  },
  totalLabel: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.space100,
    textAlign: 'center',
  },
  inputRow: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.space100,
  },
  currency: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
    fontFamily: 'Poppins-SemiBold',
  },
  input: {
    ...theme.typography.metricLarge,
    color: theme.colors.text,
    minWidth: 0,
    width: 220,
    textAlign: 'center',
    paddingVertical: 0,
  },
  rangeHint: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
    marginTop: theme.spacing.space050,
    textAlign: 'center',
  },
  perDay: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space100,
    textAlign: 'center',
  },
  label: {
    ...theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.textSubtle,
    marginTop: theme.spacing.space300,
    marginBottom: theme.spacing.space150,
    textAlign: 'center',
  },
});
