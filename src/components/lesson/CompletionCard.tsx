import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  lessonName: string;
  withQuiz: boolean;
  /** "Achievement: First guide", when finishing this guide earned one. */
  achievementLine?: string | null;
  onContinue: () => void;
}

export default function CompletionCard({ lessonName, withQuiz, achievementLine, onContinue }: Props) {
  const { height } = useWindowDimensions();

  return (
    <View style={[styles.card, { minHeight: height * 0.55 }]}>
      <Text style={styles.emoji}>{withQuiz ? '📝' : '🎉'}</Text>
      <Text style={styles.heading}>
        {withQuiz ? 'Ready for the quick check?' : 'Guide complete!'}
      </Text>
      <Text style={styles.subtitle}>{lessonName}</Text>
      {achievementLine != null && <Text style={styles.achievement}>{achievementLine}</Text>}
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={onContinue}
      >
        <Text style={styles.buttonText}>
          {withQuiz ? 'Take the quick check' : 'Back to home'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  emoji: {
    fontSize: 64,
    lineHeight: 72,
  },
  heading: {
    ...typography.title,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  achievement: {
    ...typography.heading,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    marginTop: spacing.sm,
  },
  buttonPressed: {
    backgroundColor: colors.ctaPressed,
  },
  buttonText: {
    ...typography.button,
    color: colors.ctaText,
  },
});
