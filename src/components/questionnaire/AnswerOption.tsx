import { Pressable, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  id: string;
  text: string;
  selected: boolean;
  onSelect: (id: string) => void;
}

export default function AnswerOption({ id, text, selected, onSelect }: Props) {
  return (
    <Pressable
      style={[styles.option, selected && styles.selected]}
      onPress={() => onSelect(id)}
    >
      <Text style={[styles.text, selected && styles.textSelected]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  text: {
    ...typography.body,
    color: colors.textPrimary,
  },
  textSelected: {
    color: colors.textOnDark,
  },
});
