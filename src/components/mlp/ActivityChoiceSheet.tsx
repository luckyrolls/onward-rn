import { useState } from 'react';
import { View, Text, Pressable, Modal, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useFinishActivity } from '@/hooks/useFinishActivity';
import { useAnswerFollowup } from '@/hooks/useAnswerFollowup';
import { BackendError } from '@/lib/backend';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  lessonId: string;
  lessonName: string;
  /** The follow-up row id — needed for the "Not yet" answer route. */
  followupId: string;
  /** True when /due lists it, which is the only case where "Not yet" is accepted. */
  isDue: boolean;
}

/**
 * What a PENDING activity offers when tapped — from the To do tab, the plan, or anywhere
 * else. The point is that the user has already committed, so re-reading the cards is the
 * least likely thing they want; it is offered, but not first.
 *
 * "Not for me" posts `not_for_me` to the finish route. **Until the backend R15 change is
 * live that call is a server-side no-op** on an existing row (the contract has `later` and
 * `not_for_me` repeats returning the row unchanged with `awarded: 0`), so the activity will
 * stay in To do. Wired now so only the backend has to change.
 */
export default function ActivityChoiceSheet({
  visible,
  onClose,
  lessonId,
  lessonName,
  followupId,
  isDue,
}: Props) {
  const router = useRouter();
  const { mutate: finish } = useFinishActivity();
  const { mutate: answer } = useAnswerFollowup();
  const [busy, setBusy] = useState<string | null>(null);
  const [awarded, setAwarded] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setBusy(null);
    setAwarded(null);
    setError(null);
    onClose();
  };

  const fail = (err: unknown) => {
    setBusy(null);
    setError(
      err instanceof BackendError && err.code === 'followup_lapsed'
        ? 'This follow-up has closed.'
        : 'Could not save that. Please try again.'
    );
  };

  const didIt = () => {
    setBusy('did_it');
    setError(null);
    // The finish route resolves a committed row and pays once (migration 115, F44), so it
    // works whether or not the follow-up is due — unlike the answer route's "Not yet".
    finish(
      { lessonId, choice: 'did_it' },
      {
        onSuccess: ({ awarded: paid }) => {
          setBusy(null);
          setAwarded(paid);
        },
        onError: fail,
      }
    );
  };

  const notForMe = () => {
    setBusy('not_for_me');
    setError(null);
    finish(
      { lessonId, choice: 'not_for_me' },
      { onSuccess: () => close(), onError: fail }
    );
  };

  const notYet = () => {
    setBusy('not_yet');
    setError(null);
    answer(
      { followupId, lessonId, answer: 'not_yet' },
      { onSuccess: () => close(), onError: fail }
    );
  };

  const goThroughAgain = () => {
    close();
    // The end card will show the committed state rather than the three choices.
    router.push(`/(app)/lesson/${lessonId}`);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <Text style={styles.title} numberOfLines={2}>{lessonName}</Text>

          {awarded !== null ? (
            <>
              <Text style={styles.doneHeading}>Done</Text>
              {awarded > 0 && <Text style={styles.awarded}>+{awarded} {awarded === 1 ? 'point' : 'points'}</Text>}
              <Pressable
                style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
                onPress={close}
              >
                <Text style={styles.primaryText}>Close</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
                onPress={didIt}
                disabled={busy !== null}
              >
                <Text style={styles.primaryText}>{busy === 'did_it' ? 'Saving…' : 'I did it'}</Text>
              </Pressable>

              {isDue && (
                <Pressable
                  style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
                  onPress={notYet}
                  disabled={busy !== null}
                >
                  <Text style={styles.secondaryText}>{busy === 'not_yet' ? 'Saving…' : 'Not yet'}</Text>
                </Pressable>
              )}

              <Pressable
                style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
                onPress={notForMe}
                disabled={busy !== null}
              >
                <Text style={styles.secondaryText}>
                  {busy === 'not_for_me' ? 'Saving…' : 'Not for me'}
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.ghost, pressed && styles.secondaryPressed]}
                onPress={goThroughAgain}
                disabled={busy !== null}
              >
                <Text style={styles.ghostText}>Go through it again</Text>
              </Pressable>
            </>
          )}

          {/* §6 rule 3: the glyph carries the error, never colour alone. */}
          {error !== null && <Text style={styles.error}>⚠ {error}</Text>}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  title: { ...typography.heading, color: colors.textPrimary, textAlign: 'center' },
  doneHeading: { ...typography.title, color: colors.textPrimary, textAlign: 'center' },
  awarded: { ...typography.display, color: colors.accent, textAlign: 'center' },
  primary: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  primaryPressed: { backgroundColor: colors.ctaPressed },
  primaryText: { ...typography.button, color: colors.ctaText },
  secondary: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  secondaryPressed: { backgroundColor: colors.accentBackground },
  secondaryText: { ...typography.button, color: colors.primary },
  ghost: { paddingVertical: spacing.sm, alignItems: 'center' },
  ghostText: { ...typography.caption, color: colors.textSecondary, textDecorationLine: 'underline' },
  error: { ...typography.caption, color: colors.error, textAlign: 'center' },
});
