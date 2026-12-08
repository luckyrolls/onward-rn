import { View, Text, Image, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ErrorView from '@/components/ui/ErrorView';
import { ACHIEVEMENTS_EMPTY_TEXT } from '@/config/achievements';
import { useAchievements } from '@/hooks/useAchievements';
import { useUserProfile } from '@/hooks/useUserProfile';
import { dayKeyToDate, type DayKey } from '@/lib/achievements';
import { colors, typography, spacing, radius } from '@/theme';

function formatDay(day: DayKey): string {
  return dayKeyToDate(day).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function Rewards() {
  const { data: profile } = useUserProfile();
  const { data: achievements, error, refetch } = useAchievements();
  const moosies = profile?.moosies ?? 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          source={require('../../../assets/icon-cream.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.countCard}>
          <Text style={styles.countLabel}>Your points</Text>
          <Text style={styles.count}>{moosies.toLocaleString()}</Text>
          <Text style={styles.countSub}>
            {moosies === 1 ? 'point earned' : 'points earned'}
          </Text>
        </View>

        {/* Achievements are worked out from the person's own history (useAchievements).
            A failed read is shown as a failure: an empty list would be a wrong answer. */}
        {achievements ? (
          <>
            {achievements.nextUp.length > 0 && (
              <>
                <Text style={styles.sectionTitle} accessibilityRole="header">Next up</Text>
                <View style={styles.panel}>
                  {achievements.nextUp.map(item => (
                    <View
                      key={item.id}
                      style={styles.nextRow}
                      accessible
                      accessibilityRole="progressbar"
                      accessibilityLabel={`${item.name}. ${item.counter}`}
                      accessibilityValue={{ min: 0, max: item.threshold, now: item.current }}
                    >
                      <Text style={styles.itemName}>{item.name}</Text>
                      {/* Secondary on tint. The counter underneath says the same thing in
                          words, so the bar is never the only way to read progress. */}
                      <View style={styles.track}>
                        <View style={[styles.fill, { width: `${Math.round(item.fraction * 100)}%` }]} />
                      </View>
                      <Text style={styles.itemDetail}>{item.counter}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.sectionTitle} accessibilityRole="header">Earned</Text>
            <View style={styles.panel}>
              {achievements.earned.length === 0 ? (
                <Text style={styles.emptyText}>{ACHIEVEMENTS_EMPTY_TEXT}</Text>
              ) : (
                achievements.earned.map(item => (
                  <View key={item.id} style={styles.earnedRow}>
                    {/* The coral dot is a mark only; the name beside it carries the meaning. */}
                    <View style={styles.dot} />
                    <View style={styles.earnedText}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      {item.earnedOn !== null && (
                        <Text style={styles.itemDetail}>{formatDay(item.earnedOn)}</Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        ) : error !== null ? (
          <View style={styles.panel}>
            <ErrorView
              message="We couldn't load your achievements. Please check your connection and try again."
              onRetry={refetch}
            />
          </View>
        ) : (
          <View style={[styles.panel, styles.loading]}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.itemDetail}>Loading your achievements…</Text>
          </View>
        )}

        <View style={styles.messageBlock}>
          <Text style={styles.heading}>Points add up</Text>
          <Text style={styles.body}>Every guide you complete earns points.</Text>
          <Text style={styles.body}>Your points stay with you. There is no deadline.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const DOT_SIZE = 12;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    gap: spacing.lg,
  },
  logo: {
    width: 80,
    height: 80,
  },
  countCard: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.lg,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xs,
    width: '100%',
  },
  countLabel: {
    ...typography.caption,
    color: colors.primaryOnDark,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  count: {
    fontSize: 64,
    fontWeight: '700',
    color: colors.textOnDark,
    lineHeight: 72,
  },
  countSub: {
    ...typography.body,
    color: colors.primaryOnDark,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textOnDark,
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
  // A white card on the primary ground: ink text on surface, like every other card.
  panel: {
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  loading: {
    alignItems: 'center',
  },
  nextRow: {
    gap: spacing.sm,
  },
  itemName: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  itemDetail: {
    ...typography.body,
    color: colors.textSecondary,
  },
  emptyText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  track: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.tint,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
  },
  earnedRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: colors.highlight,
    // Sits level with the first line of the name (heading line height 22).
    marginTop: (22 - DOT_SIZE) / 2,
  },
  earnedText: {
    flex: 1,
    gap: spacing.xs,
  },
  messageBlock: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  heading: {
    ...typography.title,
    color: colors.textOnDark,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.primaryOnDark,
    textAlign: 'center',
    lineHeight: 24,
  },
});
