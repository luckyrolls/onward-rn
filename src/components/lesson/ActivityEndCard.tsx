import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import { useActivityFollowup } from '@/hooks/useActivityFollowup';
import { useFinishActivity } from '@/hooks/useFinishActivity';
import { useAchievementMoment } from '@/hooks/useAchievements';
import { BackendError } from '@/lib/backend';
import type { FinishChoice, FollowupRow } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  lessonId: string;
  /** lessons.followup_after_days — null means "I'll do it" must not be offered. */
  followupAfterDays: number | null;
  onContinue: () => void;
}

function formatDue(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? 'soon'
    : d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
}

/**
 * The end of an ACTIVITY (api-contract §10): three choices instead of the ordinary
 * "Guide complete!" card, and the existing state when there already is a follow-up.
 *
 * Wording follows the web reader's ActivityEndCard so the two surfaces agree, except that
 * a skipped row reads "Not for you" here rather than the reader's "Skipped".
 */
export default function ActivityEndCard({ lessonId, followupAfterDays, onContinue }: Props) {
  const { height } = useWindowDimensions();
  const { data: existing, isLoading } = useActivityFollowup(lessonId);
  const { mutate: finish, isPending } = useFinishActivity();
  const { mark: markAchievements, line: achievementLine } = useAchievementMoment();

  const [saved, setSaved] = useState<FollowupRow | null>(null);
  const [awarded, setAwarded] = useState<number | null>(null);
  const [busy, setBusy] = useState<FinishChoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Set when the backend says this activity has no follow-up configured, so the offer is
  // withdrawn even though followupAfterDays looked non-null.
  const [laterUnavailable, setLaterUnavailable] = useState(false);

  // A row this card just wrote wins over the fetched copy, which may predate the tap.
  const row = saved ?? existing ?? null;

  const choose = (choice: FinishChoice) => {
    setBusy(choice);
    setError(null);
    // What is earned now is the "before" that the Done state compares against.
    markAchievements();
    finish(
      { lessonId, choice },
      {
        onSuccess: ({ followup, awarded: paid }) => {
          setSaved(followup);
          setAwarded(paid);
          setBusy(null);
        },
        onError: (err) => {
          setBusy(null);
          if (err instanceof BackendError && err.code === 'no_followup_configured') {
            setLaterUnavailable(true);
            setError("A follow-up isn't set up for this activity, so “I'll do it” isn't available.");
            return;
          }
          setError('Could not save that. Please try again.');
        },
      }
    );
  };

  const card = [styles.card, { minHeight: height * 0.55 }];

  if (isLoading && saved === null) {
    return (
      <View style={card}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (row) {
    return (
      <View style={card}>
        {row.status === 'committed' && (
          <>
            <Text style={styles.emoji}>🗓️</Text>
            <Text style={styles.heading}>You said you&rsquo;d do this</Text>
            {row.due_at !== null && (
              <Text style={styles.note}>We&rsquo;ll check in around {formatDue(row.due_at)}.</Text>
            )}
            <Pressable
              style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
              onPress={() => choose('did_it')}
              disabled={isPending}
            >
              <Text style={styles.primaryText}>{busy === 'did_it' ? 'Saving…' : 'I did it'}</Text>
            </Pressable>
          </>
        )}

        {row.status === 'done' && (
          <>
            <Text style={styles.emoji}>🎉</Text>
            <Text style={styles.heading}>Done</Text>
            {/* Only ever the server's number. The activity's completion pays 0; the
                "I did it" is what pays, so a repeat tap correctly shows nothing. */}
            {awarded !== null && awarded > 0 && (
              <Text style={styles.awarded}>+{awarded} {awarded === 1 ? 'point' : 'points'}</Text>
            )}
            {achievementLine !== null && <Text style={styles.achievement}>{achievementLine}</Text>}
          </>
        )}

        {row.status === 'skipped' && (
          <>
            <Text style={styles.emoji}>👍</Text>
            <Text style={styles.heading}>Not for you</Text>
          </>
        )}

        {error !== null && <Text style={styles.error}>⚠ {error}</Text>}

        <Pressable
          style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
          onPress={onContinue}
        >
          <Text style={styles.secondaryText}>Back to home</Text>
        </Pressable>
      </View>
    );
  }

  const offerLater = followupAfterDays !== null && !laterUnavailable;

  return (
    <View style={card}>
      <Text style={styles.emoji}>✅</Text>
      <Text style={styles.heading}>Did you do this?</Text>

      <View style={styles.choices}>
        <Pressable
          style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
          onPress={() => choose('did_it')}
          disabled={isPending}
        >
          <Text style={styles.primaryText}>{busy === 'did_it' ? 'Saving…' : 'I did it'}</Text>
        </Pressable>

        {offerLater && (
          <Pressable
            style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
            onPress={() => choose('later')}
            disabled={isPending}
          >
            <Text style={styles.secondaryText}>{busy === 'later' ? 'Saving…' : "I'll do it"}</Text>
          </Pressable>
        )}

        <Pressable
          style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
          onPress={() => choose('not_for_me')}
          disabled={isPending}
        >
          <Text style={styles.secondaryText}>{busy === 'not_for_me' ? 'Saving…' : 'Not for me'}</Text>
        </Pressable>
      </View>

      {error !== null && <Text style={styles.error}>⚠ {error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  emoji: { fontSize: 56, lineHeight: 64 },
  heading: { ...typography.title, color: colors.textPrimary, textAlign: 'center' },
  note: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  awarded: { ...typography.display, color: colors.accent },
  achievement: { ...typography.heading, color: colors.textPrimary, textAlign: 'center' },
  choices: { gap: spacing.md, width: '100%' },
  primary: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
  },
  primaryPressed: { backgroundColor: colors.ctaPressed },
  primaryText: { ...typography.button, color: colors.ctaText },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
  },
  secondaryPressed: { backgroundColor: colors.accentBackground },
  secondaryText: { ...typography.button, color: colors.primary },
  // §6 rule 3: never colour alone for an error — the glyph carries it too.
  error: { ...typography.caption, color: colors.error, textAlign: 'center' },
});
