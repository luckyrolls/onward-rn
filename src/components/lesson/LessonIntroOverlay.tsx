import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { ArrowLeft, ArrowRight, ScrollText } from 'lucide-react-native';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

/**
 * The one-time tap-zone intro, shown on the first lesson OR activity the user opens
 * (`has_seen_lesson_intro` is a single flag, and the screen renders both kinds).
 *
 * The copy therefore names neither kind and promises no quiz: a lesson with
 * `with_quiz = false` and every activity would make that a lie, and this component has
 * no access to the item to tell them apart.
 */
export default function LessonIntroOverlay({ visible, onDismiss }: Props) {
  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.heading}>How guides & activities work</Text>
          <Text style={styles.body}>
            Each one is a set of bite-sized cards. Navigate through them using taps:
          </Text>

          {/* Tap zone diagram */}
          <View style={styles.diagram}>
            <View style={styles.zone}>
              <View style={styles.zoneIcon}>
                <ArrowLeft size={22} color={colors.primary} strokeWidth={2} />
              </View>
              <Text style={styles.zoneLabel}>Tap left{'\n'}to go back</Text>
            </View>

            <View style={[styles.zone, styles.zoneCenter]}>
              <View style={[styles.zoneIcon, styles.zoneIconCenter]}>
                <ScrollText size={22} color={colors.textSecondary} strokeWidth={2} />
              </View>
              <Text style={[styles.zoneLabel, styles.zoneLabelCenter]}>Scroll{'\n'}content</Text>
            </View>

            <View style={styles.zone}>
              <View style={styles.zoneIcon}>
                <ArrowRight size={22} color={colors.primary} strokeWidth={2} />
              </View>
              <Text style={styles.zoneLabel}>Tap right{'\n'}to advance</Text>
            </View>
          </View>

          <Text style={styles.hint}>
            {"Get through all the cards to finish. If there's a quick check, it comes next."}
          </Text>

          <Pressable style={styles.button} onPress={onDismiss}>
            <Text style={styles.buttonText}>{"Got it, let's learn"}</Text>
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
  diagram: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  zone: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  zoneCenter: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  zoneIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accentBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneIconCenter: {
    backgroundColor: colors.background,
  },
  zoneLabel: {
    ...typography.caption,
    color: colors.textPrimary,
    textAlign: 'center',
    fontWeight: '600',
  },
  zoneLabelCenter: {
    color: colors.textSecondary,
    fontWeight: '400',
  },
  hint: {
    ...typography.caption,
    color: colors.textDisabled,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  buttonText: {
    ...typography.button,
    color: colors.ctaText,
  },
});
