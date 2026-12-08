import { View, Text, Image, Pressable, Modal, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  visible: boolean;
  pointsEarned: number;
  totalMoosies: number;
  /** "Achievement: First guide", when finishing this guide earned one. */
  achievementLine?: string | null;
  onContinue: () => void;
}

export default function QuizCompletionOverlay({ visible, pointsEarned, totalMoosies, achievementLine, onContinue }: Props) {
  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.content}>
          <Image
            source={require('../../../assets/icon-cream.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.heading}>Guide complete!</Text>

          {pointsEarned > 0 ? (
            <View style={styles.earnedBlock}>
              <Text style={styles.earnedPoints}>+{pointsEarned}</Text>
              <Text style={styles.earnedLabel}>
                {pointsEarned === 1 ? 'point' : 'points'} earned for completing this guide
              </Text>
            </View>
          ) : (
            <Text style={styles.subHeading}>
              Points add up with every guide you finish.
            </Text>
          )}

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Your total</Text>
            <Text style={styles.totalCount}>{totalMoosies.toLocaleString()}</Text>
            <Text style={styles.totalSub}>{totalMoosies === 1 ? 'point' : 'points'}</Text>
          </View>

          {achievementLine != null && <Text style={styles.achievement}>{achievementLine}</Text>}
        </View>

        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            onPress={onContinue}
          >
            <Text style={styles.buttonText}>Continue</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.xl,
  },
  logo: {
    width: 72,
    height: 72,
  },
  heading: {
    ...typography.title,
    color: colors.textOnDark,
    textAlign: 'center',
  },
  subHeading: {
    ...typography.body,
    color: colors.primaryOnDark,
    textAlign: 'center',
  },
  earnedBlock: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  earnedPoints: {
    fontSize: 64,
    fontWeight: '700',
    color: colors.textOnDark,
    lineHeight: 72,
  },
  earnedLabel: {
    ...typography.body,
    color: colors.primaryOnDark,
  },
  totalCard: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xs,
    width: '100%',
  },
  totalLabel: {
    ...typography.caption,
    color: colors.primaryOnDark,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  totalCount: {
    ...typography.display,
    color: colors.textOnDark,
  },
  totalSub: {
    ...typography.body,
    color: colors.primaryOnDark,
  },
  achievement: {
    ...typography.heading,
    color: colors.textOnDark,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  // Inverted: this overlay's background is the primary colour, so a primary button would
  // disappear into it.
  button: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  buttonPressed: {
    backgroundColor: colors.accentBackground,
  },
  buttonText: {
    ...typography.button,
    color: colors.textPrimary,
  },
});
