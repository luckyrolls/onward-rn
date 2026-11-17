import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { playColors, styles as ui } from '@/components/play/ui';
import { momentColors } from '@/components/moment/MomentFrame';
import { radius, spacing } from '@/theme';

const MOMENT_ACTIVITIES = [
  { id: 'breathing', title: 'Breathing Garden', blurb: 'A flower that opens and closes with your breath.' },
  { id: 'pond', title: 'Ripple Pond', blurb: 'Tap the water and watch the rings spread.' },
  { id: 'grounding', title: 'Grounding', blurb: '5-4-3-2-1, one step at a time.' },
] as const;

/**
 * Take a Moment: a quiet space, deliberately separate from Daily Games. No goals, scores, points,
 * streaks or "finished" states, and nothing is saved or sent.
 */
export default function TakeAMoment() {
  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={ui.h2} accessibilityRole="header">
          Take a Moment
        </Text>
        <Text style={ui.muted}>A separate, quiet space. Nothing to win, score or finish.</Text>
        {MOMENT_ACTIVITIES.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => router.push({ pathname: '/moment/[activity]', params: { activity: a.id } })}
            accessibilityRole="button"
            accessibilityLabel={`${a.title}. ${a.blurb}`}
            style={({ pressed }) => [s.card, pressed && ui.pressed]}
          >
            <Text style={ui.h3}>{a.title}</Text>
            <Text style={ui.body}>{a.blurb}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: momentColors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  card: {
    minHeight: 44,
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: playColors.border,
    backgroundColor: playColors.surface,
  },
});
