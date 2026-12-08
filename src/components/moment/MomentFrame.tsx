import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { PlayHeader } from '@/components/play/ui';
import { colors, palette, spacing } from '@/theme';

/** The app's header bar with an always-visible way to leave, plus the activity's content. */
export function MomentFrame({
  title,
  onLeave,
  leaveLabel,
  headerRight,
  children,
}: {
  title: string;
  onLeave: () => void;
  /** Shown beside the back arrow, e.g. "Stop anytime". */
  leaveLabel?: string;
  headerRight?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={s.frame}>
      <PlayHeader title={title} onBack={onLeave} backLabel={leaveLabel} right={headerRight} />
      <View style={s.body}>{children}</View>
    </View>
  );
}

/** Take a Moment visuals, all from the app palette. Decorative only: no text sits on them. */
export const momentColors = {
  bg: colors.background,
  petalOuter: palette.paleBuddha,   // tint
  petalInner: palette.lightBuddha,  // secondary
  petalCentre: palette.buddhaGold,  // coral: a small mark at the centre
  petalEdge: palette.moosiiPurple,  // primary
  water: palette.paleBuddha,        // tint
  ring: 'rgba(255,255,255,0.95)',
  ringShade: 'rgba(15,92,99,0.45)', // primary
  leaf: palette.lightBuddha,        // secondary
  leafEdge: palette.darkBuddha,
  pondEdge: palette.mist,
};

const s = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.primary },
  body: { flex: 1, gap: spacing.lg, padding: spacing.lg, backgroundColor: momentColors.bg },
});
