import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Droplets, Flower2, Footprints } from 'lucide-react-native';
import { PlayCard, PlayTabHeader, playText } from '@/components/play/ui';
import { colors, spacing } from '@/theme';

const ICON = { color: colors.primary, size: 28, strokeWidth: 1.5 } as const;

const ACTIVITIES = [
  { id: 'breathing', title: 'Breathing Garden', blurb: 'A flower that opens and closes with your breath.', icon: <Flower2 {...ICON} /> },
  { id: 'pond', title: 'Ripple Pond', blurb: 'Tap the water and watch the rings spread.', icon: <Droplets {...ICON} /> },
  { id: 'grounding', title: 'Grounding', blurb: '5-4-3-2-1, one step at a time.', icon: <Footprints {...ICON} /> },
] as const;

/**
 * Take a Moment: a quiet space, deliberately separate from Daily Games. No goals, scores, points,
 * streaks or "finished" states, and nothing is saved or sent.
 */
export default function TakeAMoment() {
  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <PlayTabHeader title="Take a Moment" />
      <ScrollView style={s.scroll} contentContainerStyle={s.content}>
        <Text style={playText.muted}>A separate, quiet space. Nothing to win, score or finish.</Text>
        {ACTIVITIES.map((a) => (
          <PlayCard
            key={a.id}
            icon={a.icon}
            title={a.title}
            description={a.blurb}
            onPress={() => router.push({ pathname: '/moment/[activity]', params: { activity: a.id } })}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.md },
});
