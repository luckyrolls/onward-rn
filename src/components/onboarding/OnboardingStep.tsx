import { View, Text, Pressable, ActivityIndicator, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WaitNote } from '@/components/ui/WaitingView';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  stepLabel: string;
  heading: string;
  subheading?: string;
  children: React.ReactNode;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  loading?: boolean;
}

export default function OnboardingStep({
  stepLabel,
  heading,
  subheading,
  children,
  onNext,
  nextLabel = 'Continue',
  nextDisabled = false,
  loading = false,
}: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{stepLabel}</Text>
          <Text style={styles.heading}>{heading}</Text>
          {subheading !== undefined && (
            <Text style={styles.subheading}>{subheading}</Text>
          )}
        </View>

        <View style={styles.body}>{children}</View>

        <Pressable
          style={[styles.button, (nextDisabled || loading) && styles.buttonDisabled]}
          onPress={onNext}
          disabled={nextDisabled || loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.ctaText} />
          ) : (
            <Text style={styles.buttonText}>{nextLabel}</Text>
          )}
        </Pressable>
        {/* A save that takes more than a moment says so; a quick one shows nothing. */}
        {loading && <WaitNote />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
    flexGrow: 1,
  },
  header: {
    gap: spacing.sm,
  },
  eyebrow: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heading: {
    ...typography.title,
    color: colors.textPrimary,
  },
  subheading: {
    ...typography.body,
    color: colors.textSecondary,
  },
  body: {
    flex: 1,
    gap: spacing.sm,
  },
  button: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: {
    ...typography.button,
    color: colors.ctaText,
  },
});
