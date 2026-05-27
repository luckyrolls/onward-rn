import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <Image
            source={require('../../assets/wordmark.png')}
            style={styles.wordmark}
            resizeMode="contain"
          />
          <Text style={styles.tagline}>
            Your guide to the first{'\n'}three years.
          </Text>
          <Text style={styles.subtitle}>
            Research-backed lessons and safety guidance,{'\n'}delivered one step at a time.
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
    height: 120,
    width: '100%',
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
  primaryButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.ctaText,
  },
  signInLink: {
    ...typography.body,
    color: colors.primaryOnDark,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
