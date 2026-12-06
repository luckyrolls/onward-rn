import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          {/* Text, not an image: there is no Onward artwork yet, and text scales with the
              reader's font size. */}
          <Text style={styles.wordmark} accessibilityRole="header">Onward</Text>
          <Text style={styles.tagline}>
            Life after treatment,{'\n'}one step at a time.
          </Text>
          <Text style={styles.subtitle}>
            Short lessons and small things to try,{'\n'}at your own pace.
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.primaryButton} onPress={() => router.push('/(onboarding)/problem')}>
            <Text style={styles.primaryButtonText}>Get started</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(onboarding)/verify')}>
            <Text style={styles.signInLink}>Already have an account? Sign in</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'space-between',
    paddingBottom: spacing.xxl,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  wordmark: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: colors.textOnDark,
    marginBottom: spacing.xl,
  },
  tagline: {
    ...typography.display,
    color: colors.textOnDark,
  },
  subtitle: {
    ...typography.body,
    color: colors.primaryOnDark,
    lineHeight: 26,
  },
  actions: {
    gap: spacing.lg,
  },
  // Inverted: this screen's background is the primary colour, so a primary button would
  // disappear into it.
  primaryButton: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.textPrimary,
  },
  signInLink: {
    ...typography.body,
    color: colors.primaryOnDark,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
