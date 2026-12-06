import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { colors, palette, radius, spacing, typography } from '@/theme';

/**
 * Pieces the Games and Take a Moment screens need that the app has no shared component for:
 * a screen header, a list card, a toggle chip and a live status line. Buttons, option lists and
 * sheets use the app's own components. Text here is never below 18pt (the games' own rule, one
 * step up from the app's 16pt body).
 */

/** Board and visual colours, all taken or blended from the app palette. */
export const playColors = {
  ...colors,
  /** Grid lines and frames that need to read as structure. */
  line: palette.moosiiPurple,
  hairline: 'rgba(94, 114, 136, 0.3)',
  /** Selected cell; related cells; cells with the same digit. */
  selected: palette.paleBuddha,
  related: palette.neutral,
  same: 'rgba(147, 165, 140, 0.35)',
  /** Hints: primary-colour frames on a light wash of the same colour. */
  hint: palette.moosiiPurple,
  hintWash: 'rgba(94, 114, 136, 0.16)',
  /** Conflicts and "doesn't fit": drawn as patterns in the attention colour, never as text colour. */
  attention: palette.redOrange,
  /** Number pad keys. */
  key: palette.neutral,
} as const;

const BODY = { ...typography.body, fontSize: 18, lineHeight: 26 };

export const playText = StyleSheet.create({
  body: { ...BODY, color: colors.textPrimary },
  muted: { ...BODY, color: colors.textSecondary },
  heading: { ...typography.heading, fontSize: 19, lineHeight: 24, color: colors.textPrimary },
  title: { ...typography.title, color: colors.textPrimary },
});

export const MIN_TAP = 44;

/** The app's dark header bar (as on the lesson screen) with an always-visible way back. */
export function PlayHeader({
  title,
  onBack,
  backLabel,
  right,
}: {
  title: string;
  onBack: () => void;
  /** Shown beside the arrow, e.g. "Stop anytime"; the arrow alone otherwise. */
  backLabel?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBack}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${backLabel ?? 'Back'}, leave ${title}`}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <ArrowLeft color={colors.textOnDark} size={22} strokeWidth={1.5} />
        {backLabel && <Text style={styles.headerAction}>{backLabel}</Text>}
      </Pressable>
      <Text style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {right ?? <View style={styles.headerSpacer} />}
    </View>
  );
}

/** A tab's own header: the same dark bar, with the tab's title and no way back. */
export function PlayTabHeader({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <Text style={[styles.headerTitle, styles.tabTitle]} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

/** A secondary action in the header bar, e.g. "Options". */
export function HeaderAction({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
    >
      <Text style={styles.headerAction}>{label}</Text>
    </Pressable>
  );
}

/** A tappable card in the app's card style (white, rounded, soft shadow) with a leading icon. */
export function PlayCard({
  icon,
  title,
  description,
  onPress,
  accessibilityLabel,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${title}. ${description}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardIcon}>{icon}</View>
      <View style={styles.cardContent}>
        <Text style={playText.heading}>{title}</Text>
        <Text style={playText.muted}>{description}</Text>
      </View>
      <ChevronRight color={colors.textSecondary} size={22} strokeWidth={1.5} />
    </Pressable>
  );
}

/** An on/off setting. On is filled and says so in words, never by colour alone. */
export function ToggleChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, on && styles.chipTextOn]}>
        {label}: {on ? 'on' : 'off'}
      </Text>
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
    <Text style={[playText.body, styles.message]} accessibilityLiveRegion="polite">
      {text ?? ''}
    </Text>
  );
}

/** Shown when bundled content fails validation. That's a build problem, not the player's. */
export function CantOpen({ what }: { what: string }) {
  return (
    <View style={styles.cantOpen} accessibilityRole="alert">
      <Text style={playText.heading}>{what} can’t open right now</Text>
      <Text style={playText.muted}>Please try again after the next app update.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    minHeight: 56,
  },
  back: { minHeight: MIN_TAP, minWidth: MIN_TAP, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  headerTitle: { ...typography.heading, color: colors.textOnDark, flex: 1 },
  tabTitle: { ...typography.title, color: colors.textOnDark },
  headerSpacer: { width: MIN_TAP },
  headerButton: { minHeight: MIN_TAP, minWidth: MIN_TAP, justifyContent: 'center', alignItems: 'flex-end' },
  headerAction: { ...typography.button, fontSize: 17, color: colors.textOnDark },
  pressed: { opacity: 0.7 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 88,
    paddingRight: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardPressed: { opacity: 0.85 },
  cardIcon: { width: 72, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentBackground },
  cardContent: { flex: 1, paddingVertical: spacing.md, gap: spacing.xs },
  chip: {
    minHeight: MIN_TAP,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.primary },
  chipText: { ...typography.button, fontSize: 17, color: colors.primary },
  chipTextOn: { color: colors.textOnDark },
  message: { fontWeight: '600', minHeight: 26 },
  cantOpen: { gap: spacing.sm, padding: spacing.xl, borderRadius: radius.lg, backgroundColor: colors.surface },
});
