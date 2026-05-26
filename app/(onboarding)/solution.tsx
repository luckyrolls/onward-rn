import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, radius } from '@/theme';

const FEATURES = [
  {
    icon: '🎯',
    heading: 'Your personal learning path',
    body: 'Moosii builds a custom queue based on your child\'s age, stage, and situation. No browsing required.',
  },
  {
    icon: '⚡',
    heading: 'Bite-sized lessons',
    body: 'Each lesson takes under 3 minutes. Swipe through cards during nap time, feeding, or any spare moment.',
  },
  {
    icon: '✅',
    heading: 'Expert-reviewed content',
    body: 'Every safety lesson is reviewed by pediatric experts before it reaches you.',
  },
  {
    icon: '🔄',
    heading: 'Adapts as you grow',
    body: 'As your child hits new milestones, your learning path updates automatically.',
  },
];

export default function SolutionScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>The solution</Text>
        <Text style={styles.heading}>
          The right guidance, exactly when you need it.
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

        <Pressable style={styles.button} onPress={() => router.push('/(onboarding)/verify')}>
          <Text style={styles.buttonText}>Create my account →</Text>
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
