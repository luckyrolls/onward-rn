import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCompleteOnboarding } from '@/hooks/useCompleteOnboarding';
import { colors, typography, spacing, radius } from '@/theme';

// TODO(post-PoC): Replace stub with RevenueCat SDK integration.
// On iOS/Android: present RevenueCat paywall, handle purchase/restore,
// then call completeOnboarding() on success. Free-trial flow goes here too.

const PLAN_FEATURES = [
  'Personalized learning path',
  'Expert-reviewed safety content',
  'Bite-sized lessons — under 3 min each',
  'Adapts as your child grows',
  'Quizzes to reinforce learning',
];

export default function PaywallScreen() {
  const router = useRouter();
  const { mutate: completeOnboarding, isPending } = useCompleteOnboarding();
  const [error, setError] = useState<string | null>(null);

  function handleStart() {
    setError(null);
    completeOnboarding(undefined, {
      onSuccess: () => router.replace('/(app)' as any),
      onError: (err) => setError(err instanceof Error ? err.message : 'Something went wrong.'),
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Step 6 of 6</Text>
          <Text style={styles.heading}>Start your free trial</Text>
          <Text style={styles.subheading}>
            7 days free, then $9.99/month. Cancel anytime.
          </Text>
        </View>

        <View style={styles.featureList}>
          {PLAN_FEATURES.map((f) => (
            <View key={f} style={styles.featureRow}>
              <Text style={styles.checkmark}>✓</Text>
              <Text style={styles.featureText}>{f}</Text>
            </View>
          ))}
        </View>

        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>Monthly plan</Text>
          <Text style={styles.price}>$9.99<Text style={styles.pricePer}>/month</Text></Text>
          <Text style={styles.trialNote}>First 7 days free</Text>
        </View>

        {error !== null && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={[styles.ctaButton, isPending && styles.buttonDisabled]}
          onPress={handleStart}
          disabled={isPending}
        >
          {isPending ? (
            <ActivityIndicator color={colors.ctaText} />
          ) : (
            <Text style={styles.ctaButtonText}>Start free trial</Text>
          )}
        </Pressable>

        <Text style={styles.legalNote}>
          Subscription renews automatically. Cancel anytime in your App Store settings.
        </Text>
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
    ...typography.display,
    color: colors.textPrimary,
  },
  subheading: {
    ...typography.body,
    color: colors.textSecondary,
  },
  featureList: {
    gap: spacing.md,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  checkmark: {
    fontSize: 18,
    color: colors.ctaBackground,
    fontWeight: '700',
    lineHeight: 24,
  },
  featureText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  priceCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  priceLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  price: {
    ...typography.display,
    color: colors.textPrimary,
  },
  pricePer: {
    ...typography.heading,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  trialNote: {
    ...typography.body,
    color: colors.ctaBackground,
    fontWeight: '600',
  },
  error: {
    ...typography.caption,
    color: colors.error,
    textAlign: 'center',
  },
  ctaButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  ctaButtonText: {
    ...typography.button,
    color: colors.ctaText,
  },
  legalNote: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
