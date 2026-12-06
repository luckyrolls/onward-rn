import { useEffect, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useFollowups } from '@/hooks/useFollowups';
import { useAnswerFollowup } from '@/hooks/useAnswerFollowup';
import { BackendError } from '@/lib/backend';
import type { FollowupAnswer } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';

/**
 * Once per app launch, not once per visit to the tab. The home screen remounts every time
 * the user switches tabs, so component state would re-ask on every return; a module-scope
 * flag lives as long as the JS bundle does, which is the app launch. Nothing is persisted:
 * the ask is meant to come back tomorrow.
 */
let askedThisLaunch = false;

/** The flag is module state, so resetting it needs a door. */
export function resetFollowupsAsk() {
  askedThisLaunch = false;
}

/**
 * The "Did you do it?" nudge for activities that are DUE, over the home screen
 * (api-contract §10).
 *
 * An overlay rather than a row: a follow-up is not part of `user_mlp` by design (contract
 * invariants 1, 8), and as an inline card it pushed the plan down the screen for as long
 * as anything was due. It interrupts once per launch and is dismissible — a commitment
 * that is merely waiting, and anything dismissed here, stays in the To do tab, so closing
 * it loses nothing.
 */
export default function FollowupsOverlay() {
  const router = useRouter();
  const { data: all = [] } = useFollowups();
  const { mutate: answer } = useAnswerFollowup();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // What the server just paid for a "Did it". Overlay-level rather than row-level because
  // a resolved row leaves the due list at once, taking any row-level confirmation with it.
  const [awarded, setAwarded] = useState<number | null>(null);

  const rows = all.filter(({ show }) => show.kind === 'committed' && show.due);

  useEffect(() => {
    if (askedThisLaunch || rows.length === 0) return;
    askedThisLaunch = true;
    setOpen(true);
  }, [rows.length]);

  // Nothing left to ask and nothing to confirm: get off the screen. This is also how a
  // "Not yet" on the last row closes the overlay — it reschedules, so the row leaves /due
  // without paying anything.
  useEffect(() => {
    if (open && rows.length === 0 && awarded === null) setOpen(false);
  }, [open, rows.length, awarded]);

  if (!open) return null;

  const close = () => {
    setOpen(false);
    setAwarded(null);
    setError(null);
  };

  const send = (followupId: string, lessonId: string, value: FollowupAnswer) => {
    setBusyId(followupId);
    setError(null);
    answer(
      { followupId, lessonId, answer: value },
      {
        onSuccess: ({ awarded: paid }) => {
          setBusyId(null);
          // Only a "Did it" resolves and pays; "Not yet" just moves the date.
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

  const openActivity = (lessonId: string) => {
    close();
    router.push(`/(app)/lesson/${lessonId}`);
  };

  return (
    <Modal visible animationType="fade" statusBarTranslucent transparent onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close}>
        {/* Swallows taps so a press inside the dialog does not reach the backdrop. */}
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.cardTitle}>Follow-ups</Text>

          {awarded !== null && (
            <View style={styles.confirm}>
              <Text style={styles.confirmText}>Done</Text>
              {/* Only ever the server's figure. It is legitimately 0 for an activity whose
                  award was already paid, so the line is conditional, not assumed. */}
              {awarded > 0 && <Text style={styles.confirmAward}>+{awarded} {awarded === 1 ? 'point' : 'points'}</Text>}
            </View>
          )}

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            {rows.map(({ row }) => (
              <View key={row.id} style={styles.item}>
                {/* Tapping the title opens the activity, which renders its own state. */}
                <Pressable onPress={() => openActivity(row.lesson_id)} hitSlop={6}>
                  <Text style={styles.name} numberOfLines={2}>
                    {row.lesson_name ?? 'Activity'}
                  </Text>
                </Pressable>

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
              </View>
            ))}
          </ScrollView>

          {/* §6 rule 3: the glyph carries the error too, never colour alone. */}
          {error !== null && <Text style={styles.error}>⚠ {error}</Text>}

          <Pressable style={styles.dismiss} onPress={close} hitSlop={8}>
            <Text style={styles.dismissText}>{rows.length === 0 ? 'Close' : 'Later'}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    width: '100%',
    // However many are due, the dialog never swallows the screen — the list scrolls.
    maxHeight: '80%',
    gap: spacing.md,
  },
  cardTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700',
  },
  scroll: { flexGrow: 0 },
  scrollContent: { gap: spacing.lg },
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
  dismiss: { alignItems: 'center', paddingTop: spacing.xs },
  dismissText: {
    ...typography.caption,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
