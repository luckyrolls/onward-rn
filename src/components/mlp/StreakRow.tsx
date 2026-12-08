import { View, Text, StyleSheet } from 'react-native';
import { useStreak } from '@/hooks/useStreak';
import { colors, typography, spacing, radius } from '@/theme';

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

function getLast7Days(): Date[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    return d;
  });
}

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default function StreakRow() {
  const { data: streak } = useStreak();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = toDateString(today);
  const days = getLast7Days();
  const streakDates = new Set((streak?.dates ?? []).map(toDateString));

  return (
    <View style={styles.container}>
      <View style={styles.card}>
      {/* `streak` is only ever undefined now (query disabled or still loading); a user
          with no recent completions resolves to a real zero, not null. */}
      {streak && streak.count > 0 ? (
        <View style={styles.countRow}>
          <Text style={styles.flame}>🔥</Text>
          <Text style={styles.countNumber}>{streak.count}</Text>
          <Text style={styles.countLabel}> day streak</Text>
        </View>
      ) : (
        <Text style={styles.noStreakText}>Start your streak today</Text>
      )}
      <View style={styles.daysRow}>
        {days.map(day => {
          const dateStr = toDateString(day);
          const isCompleted = streakDates.has(dateStr);
          const isToday = dateStr === todayStr;
          const letter = DAY_LETTERS[day.getDay()] ?? '';

          return (
            <View key={dateStr} style={[styles.dayOuter, isToday && styles.dayOuterToday]}>
              <View style={[styles.circle, isCompleted && styles.circleCompleted]}>
                <Text style={[styles.dayLetter, isCompleted && styles.dayLetterCompleted]}>
                  {letter}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
      </View>
    </View>
  );
}

const CIRCLE_SIZE = 36;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.highlight, // coral edge: a mark, no text on it
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  flame: { ...typography.title },
  countNumber: { ...typography.display, color: colors.textPrimary },
  countLabel: { ...typography.body, color: colors.textSecondary },
  noStreakText: { ...typography.body, color: colors.textSecondary },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayOuter: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 2,
  },
  dayOuterToday: {
    borderColor: colors.highlight, // coral ring around today
  },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  circleCompleted: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayLetter: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  dayLetterCompleted: {
    color: colors.textOnDark, // on a primary-filled circle
  },
});
