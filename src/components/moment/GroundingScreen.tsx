import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { parseGroundingScriptTolerant, type GroundingScript } from '@/vendor/moosii-games/core';
import { useGrounding } from '@/vendor/moosii-games/react';
import scriptFile from '@/content/moment/grounding.json';
import Button from '@/components/ui/Button';
import { CantOpen, playText } from '@/components/play/ui';
import { colors, radius, spacing, typography } from '@/theme';
import { MomentFrame } from './MomentFrame';

export function GroundingScreen({ onLeave }: { onLeave: () => void }) {
  const parsed = useMemo(() => parseGroundingScriptTolerant(scriptFile), []);
  return (
    <MomentFrame title="Grounding" onLeave={onLeave} leaveLabel="Stop anytime">
      {parsed.ok ? <Steps script={parsed.value} /> : <CantOpen what="Grounding" />}
    </MomentFrame>
  );
}

function Steps({ script }: { script: GroundingScript }) {
  const g = useGrounding(script);
  const heading = useRef<ComponentRef<typeof Text>>(null);
  const shown = useRef(g.index);

  // Move screen-reader focus to a newly shown step; not on first load.
  useEffect(() => {
    if (shown.current === g.index) return;
    shown.current = g.index;
    if (heading.current) AccessibilityInfo.sendAccessibilityEvent(heading.current, 'focus');
  }, [g.index]);

  return (
    <View style={s.wrap}>
      <View style={s.card}>
        <View style={s.count} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={s.countText}>{g.step.count}</Text>
        </View>
        <Text ref={heading} style={s.heading} accessibilityRole="header" accessibilityLabel={`${g.step.count} ${g.step.heading}`}>
          {g.step.heading}
        </Text>
        <Text style={s.prompt}>{g.step.prompt}</Text>
        <Text style={playText.muted}>
          Step {g.index + 1} of {g.total}
        </Text>
      </View>
      <View style={s.nav}>
        <View style={s.navButton}>
          <Button label="Previous" variant="secondary" accessibilityLabel="Previous step" onPress={g.back} disabled={g.isFirst} />
        </View>
        <View style={s.navButton}>
          {g.isLast ? <Button label="Start again" onPress={g.restart} /> : <Button label="Next" accessibilityLabel="Next step" onPress={g.next} />}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: spacing.lg },
  card: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  count: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.accentBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontSize: 44, fontWeight: '800', color: colors.textPrimary },
  heading: { ...typography.display, color: colors.textPrimary, textAlign: 'center' },
  prompt: { fontSize: 22, lineHeight: 32, color: colors.textPrimary, textAlign: 'center' },
  nav: { flexDirection: 'row', gap: spacing.md },
  navButton: { flex: 1 },
});
