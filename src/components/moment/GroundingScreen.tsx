import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { parseGroundingScriptTolerant, type GroundingScript } from '@/vendor/moosii-games/core';
import { useGrounding } from '@/vendor/moosii-games/react';
import scriptFile from '@/content/moment/grounding.json';
import { PlayButton, playColors as colors, styles as ui, CantOpen } from '@/components/play/ui';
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
        <Text style={ui.muted}>
          Step {g.index + 1} of {g.total}
        </Text>
      </View>
      <View style={[ui.row, s.nav]}>
        <PlayButton label="Back" onPress={g.back} disabled={g.isFirst} />
        {g.isLast ? <PlayButton label="Start again" primary onPress={g.restart} /> : <PlayButton label="Next" primary onPress={g.next} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 16 },
  card: { alignItems: 'center', gap: 12, padding: 24, borderRadius: 16, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  count: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 44, fontWeight: '800', color: colors.text },
  heading: { fontSize: 28, fontWeight: '700', color: colors.text, textAlign: 'center' },
  prompt: { fontSize: 22, lineHeight: 33, color: colors.text, textAlign: 'center' },
  nav: { justifyContent: 'center' },
});
