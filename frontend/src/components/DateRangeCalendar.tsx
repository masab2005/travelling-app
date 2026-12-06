import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import {
  daysInMonth,
  firstWeekdayOfMonth,
  monthLabel,
  nextRangeSelection,
  parseIsoDate,
  toIsoDate,
} from '../utils/date';

// A month-view calendar for picking a start and end date, no new
// package. Seven columns fit a narrow phone because each day is a
// flex cell; the cells are 48 tall, the minimum touch target.
// The first tap sets the start date, the second tap on or after
// it sets the end date, and a tap before the start moves the
// start. Dates before today are disabled: a trip cannot start in
// the past. The month cannot be moved before the current month,
// for the same reason. Start and end days are brand-filled
// circles, the days between them are a light brand band, and
// every state is a word and a shape as well as a colour, never
// colour alone.
type DateRangeCalendarProps = {
  startDate: string | null;
  endDate: string | null;
  onDatesChange: (startDate: string | null, endDate: string | null) => void;
};

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type CalendarCell = {
  key: string;
  iso: string | null;
};

export default function DateRangeCalendar({
  startDate,
  endDate,
  onDatesChange,
}: DateRangeCalendarProps) {
  const today = new Date();
  const todayIso = toIsoDate(today);
  const [view, setView] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  });

  const atCurrentMonth =
    view.year === today.getFullYear() && view.month === today.getMonth();

  // The prev button is disabled at the current month, so this
  // never moves before today.
  const shiftMonth = (delta: number) => {
    setView((current) => {
      const month = current.month + delta;
      if (month < 0) {
        return { year: current.year - 1, month: 11 };
      }
      if (month > 11) {
        return { year: current.year + 1, month: 0 };
      }
      return { year: current.year, month };
    });
  };

  // The grid is the month's days padded with blanks so every week
  // row has seven cells; without the trailing blanks the last row
  // would stretch its cells wider than the rows above it.
  const cells: CalendarCell[] = [];
  for (let i = 0; i < firstWeekdayOfMonth(view.year, view.month); i += 1) {
    cells.push({ key: `blank-start-${i}`, iso: null });
  }
  for (let day = 1; day <= daysInMonth(view.year, view.month); day += 1) {
    cells.push({
      key: `day-${day}`,
      iso: toIsoDate(new Date(view.year, view.month, day)),
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ key: `blank-end-${cells.length}`, iso: null });
  }
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const handleDayPress = (iso: string, disabled: boolean) => {
    if (disabled) {
      return;
    }
    const next = nextRangeSelection(startDate, endDate, iso);
    onDatesChange(next.startDate, next.endDate);
  };

  const renderDay = (iso: string) => {
    const disabled = iso < todayIso;
    const selected = iso === startDate || iso === endDate;
    const inRange =
      startDate !== null &&
      endDate !== null &&
      iso > startDate &&
      iso < endDate;
    const day = parseIsoDate(iso);
    return (
      <Pressable
        key={iso}
        testID={`calendar-day-${iso}`}
        accessibilityRole="button"
        accessibilityLabel={`${day.getDate()} ${monthLabel(view.year, view.month)}`}
        accessibilityState={{ disabled, selected }}
        disabled={disabled}
        onPress={() => handleDayPress(iso, disabled)}
        style={[
          styles.dayCell,
          selected ? styles.dayCellSelected : null,
          inRange ? styles.dayCellInRange : null,
        ]}
      >
        <Text
          style={[
            styles.dayText,
            selected ? styles.dayTextSelected : null,
            inRange ? styles.dayTextInRange : null,
            disabled ? styles.dayTextDisabled : null,
          ]}
        >
          {day.getDate()}
        </Text>
      </Pressable>
    );
  };

  return (
    <View>
      <View style={styles.monthHeader}>
        <Pressable
          testID="calendar-prev-month"
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          disabled={atCurrentMonth}
          accessibilityState={{ disabled: atCurrentMonth }}
          onPress={() => shiftMonth(-1)}
          style={styles.monthNavButton}
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={
              atCurrentMonth ? theme.colors.textMuted : theme.colors.text
            }
          />
        </Pressable>
        <Text testID="calendar-month-label" style={styles.monthLabel}>
          {monthLabel(view.year, view.month)}
        </Text>
        <Pressable
          testID="calendar-next-month"
          accessibilityRole="button"
          accessibilityLabel="Next month"
          onPress={() => shiftMonth(1)}
          style={styles.monthNavButton}
        >
          <Ionicons
            name="chevron-forward"
            size={24}
            color={theme.colors.text}
          />
        </Pressable>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAY_NAMES.map((name) => (
          <Text key={name} style={styles.weekday}>
            {name}
          </Text>
        ))}
      </View>

      {weeks.map((week, weekIndex) => (
        <View key={`week-${weekIndex}`} style={styles.weekRow}>
          {week.map((cell) =>
            cell.iso === null ? (
              <View key={cell.key} style={styles.dayCell} />
            ) : (
              renderDay(cell.iso)
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.space100,
  },
  monthNavButton: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    ...theme.typography.heading,
    flex: 1,
    textAlign: 'center',
    color: theme.colors.text,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.space100,
  },
  weekday: {
    ...theme.typography.caption,
    flex: 1,
    textAlign: 'center',
    color: theme.colors.textMuted,
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    height: theme.wizard.calendarDayHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellSelected: {
    backgroundColor: theme.colors.backgroundBrandBold,
    borderRadius: theme.radius.full,
  },
  dayCellInRange: {
    backgroundColor: theme.colors.brandSoft,
  },
  dayText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  dayTextSelected: {
    color: theme.colors.textOnBrand,
    fontWeight: '600',
  },
  dayTextInRange: {
    color: theme.colors.textSelected,
  },
  dayTextDisabled: {
    color: theme.colors.textMuted,
  },
});
