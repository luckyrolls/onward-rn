import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

export default function QuestionnaireIntroOverlay({ visible, onDismiss }: Props) {
  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🎯</Text>

          <Text style={styles.heading}>Quick milestone check-in</Text>

          <Text style={styles.body}>
            These short questions help us understand where you and your baby are right now — so your learning path stays perfectly timed and relevant.
          </Text>

          <Text style={styles.body}>
            There are no right or wrong answers. Just tap what feels most true.
          </Text>

          <Pressable style={styles.button} onPress={onDismiss}>
            <Text style={styles.buttonText}>Got it, let's go</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    width: '100%',
    gap: spacing.lg,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 52,
  },
  heading: {
    ...typography.title,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  button: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    width: '100%',
  },
  buttonText: {
    ...typography.button,
    color: colors.ctaText,
  },
});
