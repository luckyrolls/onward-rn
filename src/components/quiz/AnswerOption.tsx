import { Text, Pressable, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  text: string;
  state: 'idle' | 'correct' | 'incorrect' | 'dimmed';
  onPress: () => void;
}

export default function AnswerOption({ text, state, onPress }: Props) {
  return (
    <Pressable
      style={[styles.option, styles[state]]}
      onPress={onPress}
      disabled={state !== 'idle'}
    >
      <Text style={[styles.text, state === 'idle' ? styles.textIdle : styles.textAnswered]}>
        {text}
      </Text>
      {state === 'correct' && <Text style={styles.indicator}>✓</Text>}
      {state === 'incorrect' && <Text style={styles.indicator}>✗</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  idle: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  correct: {
    borderColor: colors.success,
    backgroundColor: colors.successBackground,
  },
  incorrect: {
    borderColor: colors.error,
    backgroundColor: colors.errorBackground,
  },
  dimmed: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
    opacity: 0.4,
  },
  text: {
    ...typography.body,
    flex: 1,
  },
  textIdle: {
    color: colors.textPrimary,
  },
  textAnswered: {
    color: colors.textPrimary,
  },
  indicator: {
    fontSize: 16,
    fontWeight: '700',
  },
});
