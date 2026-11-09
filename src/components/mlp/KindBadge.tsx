import { View, Text, StyleSheet } from 'react-native';
import type { LessonKind } from '@/types/domain';
import { colors, typography, radius, spacing } from '@/theme';

/**
 * "Read" for a lesson, "Do" for an activity (`lessons.kind`, backend migration 107).
 * Wording matches the web reader's KindBadge so the two surfaces agree.
 */
export default function KindBadge({ kind }: { kind: LessonKind }) {
  const isActivity = kind === 'activity';
  return (
    <View style={[styles.badge, isActivity ? styles.activity : styles.lesson]}>
      <Text style={[styles.text, isActivity ? styles.activityText : styles.lessonText]}>
        {isActivity ? 'Do' : 'Read'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  // An activity asks for an action, so it carries the warmer accent. A lesson is the
  // default and stays quiet — per §6 rule 2, the loud CTA colour is reserved for buttons.
  activity: {
    backgroundColor: colors.accentBackground,
    borderColor: colors.accentBorder,
  },
  lesson: {
    backgroundColor: 'transparent',
    borderColor: colors.border,
  },
  text: {
    ...typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  activityText: { color: colors.accent },
  lessonText: { color: colors.textSecondary },
});
