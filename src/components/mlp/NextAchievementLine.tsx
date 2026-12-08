import { Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useAchievements } from '@/hooks/useAchievements';
import { nextLineText } from '@/lib/achievements';
import { colors, typography, spacing } from '@/theme';

/**
 * One quiet line under the path screen's header: the achievement closest to done, and how
 * far off it is. Tapping it opens Rewards.
 *
 * It renders nothing while loading, nothing if the history could not be read (Rewards is
 * where that failure is shown, with a retry), and nothing once everything is earned.
 */
export default function NextAchievementLine() {
  const router = useRouter();
  const { data } = useAchievements();
  const next = data?.nextUp[0];

  if (!next) return null;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={() => router.navigate('/(app)/(tabs)/rewards')}
      accessibilityRole="link"
      accessibilityHint="Opens Rewards"
    >
      <Text style={styles.text}>{nextLineText(next)}</Text>
      <ChevronRight color={colors.textSecondary} size={20} strokeWidth={1.5} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  rowPressed: {
    opacity: 0.6,
  },
  text: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
});
