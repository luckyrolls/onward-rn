import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '@/theme';

/**
 * The one way this app says "wait" between entering the sign-in code and the first screen.
 *
 * The backend is a free instance that sleeps: its first answer can take 30 seconds or
 * more, and a bare spinner (or nothing at all) on a cream screen reads as a broken app.
 * So every wait on that path shows a spinner WITH words, and after ten seconds a second
 * line that says the wait is expected. The wording is Mark's (2026-12-08); keep both
 * strings here so they change in one place.
 */
export const WAIT_TEXT = 'Getting things ready…';
export const WAIT_SLOW_TEXT = 'Still working. This can take up to a minute.';
export const WAIT_SLOW_AFTER_MS = 10_000;

/** True once `ms` has passed since this component mounted. */
function useElapsed(ms: number): boolean {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setElapsed(true), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return elapsed;
}

interface Props {
  /**
   * Fill the space it is given and paint the screen background (the default). Pass false
   * inside something that already has a background and its own height.
   */
  fill?: boolean;
}

/** A spinner and the waiting words, centred. Mount it only while waiting: the clock starts at mount. */
export default function WaitingView({ fill = true }: Props) {
  const slow = useElapsed(WAIT_SLOW_AFTER_MS);

  return (
    <View style={[styles.container, fill && styles.fill]} accessibilityRole="progressbar">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text} accessibilityLiveRegion="polite">{WAIT_TEXT}</Text>
      {slow && (
        <Text style={styles.slow} accessibilityLiveRegion="polite">{WAIT_SLOW_TEXT}</Text>
      )}
    </View>
  );
}

/**
 * The same words for a wait that lives inside a button (the button keeps its own
 * spinner). Nothing shows for the first second, so a save that returns at once does not
 * flash a line of text; render it only while the wait is on.
 */
export function WaitNote() {
  const started = useElapsed(1_000);
  const slow = useElapsed(WAIT_SLOW_AFTER_MS);
  if (!started) return null;
  return (
    <Text style={styles.note} accessibilityLiveRegion="polite">
      {slow ? WAIT_SLOW_TEXT : WAIT_TEXT}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  text: {
    ...typography.heading,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  slow: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  note: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
