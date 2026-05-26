import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';

const PROBLEMS = [
  {
    icon: '😰',
    heading: 'Information overload',
    body: 'Parenting advice is everywhere — and most of it contradicts itself.',
  },
  {
    icon: '🔍',
    heading: 'Hard to know what matters',
    body: "Ages 0–3 are the most critical years for your child's development. What should you actually focus on?",
  },
  {
    icon: '⏱️',
    heading: 'No time to research',
    body: 'Between feeding, sleeping, and keeping everyone alive, who has hours to read studies?',
  },
];

export default function ProblemScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>The problem</Text>
        <Text style={styles.heading}>
          Parenting the first three years is hard enough.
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
          <Text style={styles.buttonText}>There's a better way →</Text>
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
