import { View, Text, Pressable, StyleSheet } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  message: string;
  onRetry: () => void;
}

export default function ErrorView({ message, onRetry }: Props) {
  return (
    <View style={styles.container}>
      <AlertCircle color={colors.error} size={32} strokeWidth={1.5} />
      <Text style={styles.label}>Error</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={onRetry}
      >
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  label: {
    ...typography.heading,
    color: colors.error,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  button: {
    marginTop: spacing.sm,
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
  },
  buttonPressed: {
    backgroundColor: colors.ctaPressed,
  },
  buttonText: {
    ...typography.button,
    color: colors.ctaText,
  },
});
