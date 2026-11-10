import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useFollowups } from '@/hooks/useFollowups';
import { useAnswerFollowup } from '@/hooks/useAnswerFollowup';
import { BackendError } from '@/lib/backend';
import type { FollowupAnswer } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';

/**
 * Follow-ups, shown ABOVE the plan on home (api-contract §10).
 *
 * Its own card, never plan rows and never the plan query: a follow-up is not part of
 * `user_mlp` by design (contract invariants 1, 8).
 *
 * DUE items only — this card is the "Did you do it?" nudge. A commitment that is merely
 * waiting lives in the To do tab, so the two surfaces never say the same thing twice.
 * It hides itself when nothing is due, except while a "Did it" confirmation is still
 * showing: resolving the last due row would otherwise unmount the card and take the
 * confirmation with it.
 */
export default function FollowupsCard() {
  const router = useRouter();
  const { data: all = [] } = useFollowups();
  const { mutate: answer } = useAnswerFollowup();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // What the server just paid for a "Did it". Held in card state rather than row state
  // because a resolved row leaves the due list immediately, taking any row-level
  // confirmation with it — and when it was the only due row the card itself would unmount.
  const [awarded, setAwarded] = useState<number | null>(null);

  // Clear the confirmation after a few seconds so it doesn't sit on the home screen
  // forever. Keyed on the value, so a second answer restarts the window.
  useEffect(() => {
    if (awarded === null) return;
    const timer = setTimeout(() => setAwarded(null), 6000);
    return () => clearTimeout(timer);
  }, [awarded]);

  const rows = all.filter(({ show }) => show.kind === 'committed' && show.due);
  // Stay mounted while a confirmation is showing, even with nothing left due.
  if (rows.length === 0 && awarded === null) return null;

  const send = (followupId: string, lessonId: string, value: FollowupAnswer) => {
    setBusyId(followupId);
    setError(null);
    answer(
      { followupId, lessonId, answer: value },
      {
        onSuccess: ({ awarded: paid }) => {
          setBusyId(null);
          // Only a "Did it" resolves and pays; "Not yet" just moves the date, and the row
          // stays on the card, so a confirmation there would be noise.
          if (value === 'did_it') setAwarded(paid);
        },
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

        {awarded !== null && (
          <View style={styles.confirm}>
            <Text style={styles.confirmText}>Done</Text>
            {/* Only ever the server's figure. It is legitimately 0 for an activity whose
                award was already paid, so the line is conditional rather than assumed. */}
            {awarded > 0 && <Text style={styles.confirmAward}>+{awarded} Moosies</Text>}
          </View>
        )}

        {rows.map(({ row, show }) => (
          <View key={row.id} style={styles.item}>
            {/* Tapping the title opens the activity, which renders its own state. */}
            <Pressable onPress={() => router.push(`/(app)/lesson/${row.lesson_id}`)} hitSlop={6}>
              <Text style={styles.name} numberOfLines={2}>
                {row.lesson_name ?? 'Activity'}
              </Text>
            </Pressable>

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
  confirm: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  confirmText: { ...typography.heading, color: colors.textPrimary },
  confirmAward: { ...typography.heading, color: colors.accent, fontWeight: '700' },
  name: { ...typography.heading, color: colors.textPrimary },
  status: { ...typography.body, color: colors.textPrimary },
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
