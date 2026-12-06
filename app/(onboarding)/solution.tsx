import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';

const FEATURES = [
  {
    icon: '🧭',
    heading: 'Your path',
    body: 'Onward lines up what to look at next, so you do not have to go searching.',
  },
  {
    icon: '📖',
    heading: 'Short lessons',
    body: 'Each lesson is a few short cards. Read one when you have a moment, and stop whenever you like.',
  },
  {
    icon: '🌱',
    heading: 'Small things to try',
    body: 'Some lessons end with something to do in your own time. You decide if and when.',
  },
  {
    icon: '🔄',
    heading: 'Changes with you',
    body: 'A few short questions now and then help keep your path relevant to you.',
  },
];

export default function SolutionScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>How Onward helps</Text>
        <Text style={styles.heading}>
          A steady path, a little at a time.
        </Text>

        <View style={styles.cards}>
          {FEATURES.map((f) => (
            <View key={f.heading} style={styles.card}>
              <Text style={styles.icon}>{f.icon}</Text>
              <View style={styles.cardText}>
                <Text style={styles.cardHeading}>{f.heading}</Text>
                <Text style={styles.cardBody}>{f.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.note}>
          Onward shares general information. It is not medical advice and does not replace
          your care team.
        </Text>

        <Pressable style={styles.button} onPress={() => router.push('/(onboarding)/verify')}>
          <Text style={styles.buttonText}>Continue with email</Text>
        </Pressable>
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
  cards: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  icon: {
    fontSize: 28,
    lineHeight: 34,
  },
  cardText: {
    flex: 1,
    gap: spacing.xs,
  },
  cardHeading: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  cardBody: {
    ...typography.body,
    color: colors.textSecondary,
  },
  note: {
    ...typography.body,
    color: colors.textSecondary,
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
