import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useFollowups } from '@/hooks/useFollowups';
import { useAnswerFollowup } from '@/hooks/useAnswerFollowup';
import { BackendError } from '@/lib/backend';
import type { FollowupAnswer } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';

function formatDue(iso: string | null): string {
  if (iso === null) return 'soon';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? 'soon'
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Follow-ups, shown ABOVE the plan on home (api-contract §10).
 *
 * Its own card, never plan rows and never the plan query: a follow-up is not part of
 * `user_mlp` by design (contract invariants 1, 8). Hidden entirely when there is nothing
 * to show — skipped and lapsed rows are dropped upstream in useFollowups.
 */
export default function FollowupsCard() {
  const router = useRouter();
  const { data: rows = [] } = useFollowups();
  const { mutate: answer } = useAnswerFollowup();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (rows.length === 0) return null;

  const send = (followupId: string, lessonId: string, value: FollowupAnswer) => {
    setBusyId(followupId);
    setError(null);
    answer(
      { followupId, lessonId, answer: value },
      {
        onSuccess: () => setBusyId(null),
        onError: (err) => {
          setBusyId(null);
          setError(
            err instanceof BackendError && err.code === 'followup_lapsed'
              ? 'This follow-up has closed.'
              : 'Could not save that. Please try again.'
          );
        },
      }
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Follow-ups</Text>

        {rows.map(({ row, show }) => (
          <View key={row.id} style={styles.item}>
            {/* Tapping the title opens the activity, which renders its own state. */}
            <Pressable onPress={() => router.push(`/(app)/lesson/${row.lesson_id}`)} hitSlop={6}>
              <Text style={styles.name} numberOfLines={2}>
                {row.lesson_name ?? 'Activity'}
              </Text>
            </Pressable>

            {show.kind === 'done' && <Text style={styles.done}>Done</Text>}

            {show.kind === 'committed' && !show.due && (
              <>
                <Text style={styles.status}>You said you&rsquo;d do this</Text>
                <Text style={styles.note}>We&rsquo;ll check in around {formatDue(row.due_at)}.</Text>
                <View style={styles.actions}>
                  <Pressable
                    style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
                    onPress={() => send(row.id, row.lesson_id, 'did_it')}
                    disabled={busyId !== null}
                  >
                    <Text style={styles.primaryText}>
                      {busyId === row.id ? 'Saving…' : 'I did it'}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}

            {show.kind === 'committed' && show.due && (
              <>
                <Text style={styles.status}>Did you do it?</Text>
                <View style={styles.actions}>
                  <Pressable
                    style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
                    onPress={() => send(row.id, row.lesson_id, 'did_it')}
                    disabled={busyId !== null}
                  >
                    <Text style={styles.primaryText}>
                      {busyId === row.id ? 'Saving…' : 'Did it'}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
                    onPress={() => send(row.id, row.lesson_id, 'not_yet')}
                    disabled={busyId !== null}
                  >
                    <Text style={styles.secondaryText}>Not yet</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        ))}

        {/* §6 rule 3: the glyph carries the error too, never colour alone. */}
        {error !== null && <Text style={styles.error}>⚠ {error}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderLeftWidth: 4,
    // Visually distinct from the plan: the accent edge marks it as a different surface,
    // where StreakRow uses the primary purple.
    borderLeftColor: colors.accentBorder,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  cardTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700',
  },
  item: { gap: spacing.xs },
  name: { ...typography.heading, color: colors.textPrimary },
  status: { ...typography.body, color: colors.textPrimary },
  note: { ...typography.caption, color: colors.textSecondary },
  done: { ...typography.body, color: colors.accent, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.xs },
  primary: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  primaryPressed: { backgroundColor: colors.ctaPressed },
  primaryText: { ...typography.button, color: colors.ctaText },
  secondary: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  secondaryPressed: { backgroundColor: colors.accentBackground },
  secondaryText: { ...typography.button, color: colors.primary },
  error: { ...typography.caption, color: colors.error },
});
