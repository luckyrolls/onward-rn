import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';

const PROBLEMS = [
  {
    icon: '📚',
    heading: 'A lot to take in',
    body: 'There is plenty of advice out there, and it does not always agree.',
  },
  {
    icon: '🧭',
    heading: 'Hard to know where to start',
    body: 'When there is so much you could do, it helps to have one next step.',
  },
  {
    icon: '🌿',
    heading: 'Your energy matters',
    body: 'Finding something useful should not take hours of reading.',
  },
];

export default function ProblemScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>After treatment</Text>
        <Text style={styles.heading}>
          Life after treatment brings its own questions.
        </Text>

        <View style={styles.cards}>
          {PROBLEMS.map((p) => (
            <View key={p.heading} style={styles.card}>
              <Text style={styles.icon}>{p.icon}</Text>
              <View style={styles.cardText}>
                <Text style={styles.cardHeading}>{p.heading}</Text>
                <Text style={styles.cardBody}>{p.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable style={styles.button} onPress={() => router.push('/(onboarding)/solution')}>
          <Text style={styles.buttonText}>See how Onward helps</Text>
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
