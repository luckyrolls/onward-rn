import { useEffect } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors as theme, radius, spacing } from '@/theme';

/**
 * Shared pieces for the Games and Take a Moment screens. These follow the games' own rules,
 * which are stricter than the rest of the app: text at least 18pt, tap targets at least 44pt,
 * and nothing shown by colour alone.
 */
export const playColors = {
  text: theme.textPrimary,
  muted: theme.textSecondary,
  surface: theme.surface,
  background: theme.background,
  border: '#cfc6b8',
  strong: theme.primary,
  tile: '#efe8dc',
  entry: '#1d5bb8',
  attention: '#b8560b',
} as const;

export const MIN_TAP = 44;

interface ButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  selected?: boolean;
  accessibilityLabel?: string;
}

export function PlayButton({ label, onPress, disabled, primary, selected, accessibilityLabel }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
      style={({ pressed }) => [
        styles.button,
        (primary || selected) && styles.buttonFilled,
        disabled && styles.buttonDisabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, (primary || selected) && styles.buttonTextFilled]}>{label}</Text>
    </Pressable>
  );
}

/** A status line that screen readers announce when it changes. */
export function LiveMessage({ text }: { text: string | null }) {
  useEffect(() => {
    // Android honours accessibilityLiveRegion; iOS needs an explicit announcement.
    if (text && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
  return (
    <Text style={styles.message} accessibilityLiveRegion="polite">
      {text ?? ''}
    </Text>
  );
}

/** Shown when bundled content fails validation. That's a build problem, not the player's. */
export function CantOpen({ what }: { what: string }) {
  return (
    <View style={styles.cantOpen} accessibilityRole="alert">
      <Text style={styles.h3}>{what} can’t open right now</Text>
      <Text style={styles.body}>Please try again after the next app update.</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  body: { fontSize: 18, lineHeight: 26, color: playColors.text },
  muted: { fontSize: 18, lineHeight: 26, color: playColors.muted },
  h2: { fontSize: 24, lineHeight: 30, fontWeight: '700', color: playColors.text },
  h3: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: playColors.text },
  message: { fontSize: 18, lineHeight: 26, fontWeight: '600', color: playColors.text, minHeight: 26 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  button: {
    minHeight: MIN_TAP,
    minWidth: MIN_TAP,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: playColors.strong,
    backgroundColor: playColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonFilled: { backgroundColor: playColors.strong },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontSize: 18, fontWeight: '700', color: playColors.strong },
  buttonTextFilled: { color: theme.textOnDark },
  pressed: { opacity: 0.75 },
  cantOpen: { gap: spacing.sm, padding: spacing.lg, borderWidth: 2, borderColor: playColors.strong, borderRadius: radius.lg, backgroundColor: playColors.surface },
});
