import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { nextPace, parseBreathingPatternsTolerant, type BreathingPattern } from '@/vendor/moosii-games/core';
import { useBreathing } from '@/vendor/moosii-games/react';
import patternsFile from '@/content/moment/breathing-patterns.json';
import Button from '@/components/ui/Button';
import OptionPicker from '@/components/onboarding/OptionPicker';
import { CantOpen, HeaderAction, LiveMessage, playText } from '@/components/play/ui';
import { colors, radius, spacing, typography } from '@/theme';
import { MomentFrame, momentColors as c } from './MomentFrame';
import { rnClock, useReduceMotion } from './platform';

type PaceChoice = 'Slower' | 'Usual' | 'Faster';

const LENGTHS: { label: string; ms: number | null }[] = [
  { label: '1 min', ms: 60_000 },
  { label: '3 min', ms: 180_000 },
  { label: '5 min', ms: 300_000 },
  { label: 'No timer', ms: null },
];

interface Settings {
  length: string;
  pace: PaceChoice;
}

/** 1 minute at the usual pace, with the standard pattern. */
const DEFAULTS: Settings = { length: '1 min', pace: 'Usual' };
const PETALS = Array.from({ length: 8 }, (_, i) => i * 45);

/**
 * Breathing Garden. Opens on the flower and one Start button; length and pace live in an
 * Options sheet. Settings last for this visit only: the app has no local preferences store.
 */
export function BreathingScreen({ onLeave }: { onLeave: () => void }) {
  const parsed = useMemo(() => parseBreathingPatternsTolerant(patternsFile), []);
  const [chosen, setChosen] = useState<Settings>(DEFAULTS);
  // What the garden runs with. A change made mid-session waits for the next session.
  const [applied, setApplied] = useState<Settings>(DEFAULTS);
  const [running, setRunning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  // Read when a session ends (an effect in Garden), so it is kept current in an effect too.
  const chosenRef = useRef(chosen);
  useEffect(() => {
    chosenRef.current = chosen;
  }, [chosen]);

  if (!parsed.ok) {
    return (
      <MomentFrame title="Breathing Garden" onLeave={onLeave}>
        <CantOpen what="Breathing Garden" />
      </MomentFrame>
    );
  }
  // The standard pattern is the first in the clinician-owned config.
  const pattern = parsed.value.patterns[0]!;
  const paces: PaceChoice[] = [
    ...(nextPace(pattern, 1, 'slower') !== null ? (['Slower'] as const) : []),
    'Usual',
    ...(nextPace(pattern, 1, 'faster') !== null ? (['Faster'] as const) : []),
  ];

  const choose = (next: Settings) => {
    setChosen(next);
    if (!running) setApplied(next);
  };
  const onRunningChange = (isRunning: boolean, endedByTimer: boolean) => {
    setRunning(isRunning);
    if (isRunning) {
      setEnded(false);
      return;
    }
    setEnded(endedByTimer);
    setApplied(chosenRef.current);
  };

  return (
    <MomentFrame
      title="Breathing Garden"
      onLeave={onLeave}
      headerRight={<HeaderAction label="Options" accessibilityLabel="Options: length and pace" onPress={() => setOptionsOpen(true)} />}
    >
      <ScrollView contentContainerStyle={s.content}>
        <Garden
          key={`${applied.length}|${applied.pace}`}
          pattern={pattern}
          settings={applied}
          ended={ended}
          onRunningChange={onRunningChange}
        />
      </ScrollView>
      <OptionsSheet
        visible={optionsOpen}
        settings={chosen}
        paces={paces}
        running={running}
        onChange={choose}
        onClose={() => setOptionsOpen(false)}
      />
    </MomentFrame>
  );
}

function Garden({
  pattern,
  settings,
  ended,
  onRunningChange,
}: {
  pattern: BreathingPattern;
  settings: Settings;
  ended: boolean;
  onRunningChange: (running: boolean, endedByTimer: boolean) => void;
}) {
  const sessionMs = LENGTHS.find((l) => l.label === settings.length)?.ms ?? null;
  const breath = useBreathing(pattern, { clock: rnClock, sessionMs });
  const reduced = useReduceMotion();
  // State, not a ref: the value is read during render to build the animated styles.
  const [open] = useState(() => new Animated.Value(0));
  const isOpen = breath.phase === 'inhale' || breath.phase === 'hold_in';
  const stoppedByPlayer = useRef(false);
  const wasRunning = useRef(false);

  // Apply the chosen pace once, one step either way, within the validator's bounds.
  useEffect(() => {
    if (settings.pace === 'Slower') breath.slower();
    if (settings.pace === 'Faster') breath.faster();
    // The garden remounts whenever the settings change, so this runs once per setting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tell the screen when a session starts or ends, and whether the timer ended it.
  useEffect(() => {
    if (breath.running === wasRunning.current) return;
    wasRunning.current = breath.running;
    onRunningChange(breath.running, !breath.running && !stoppedByPlayer.current);
    stoppedByPlayer.current = false;
  }, [breath.running, onRunningChange]);

  // One native-driven animation per phase, lasting exactly the time left in that phase.
  useEffect(() => {
    const anim = Animated.timing(open, {
      toValue: isOpen ? 1 : 0,
      duration: breath.running ? Math.max(0, breath.phaseRemainingMs) : 1200,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [breath.phaseSerial, breath.running, breath.phaseRemainingMs, isOpen, open]);

  const stop = () => {
    stoppedByPlayer.current = true;
    breath.stop();
  };

  // Reduced motion: no scaling or turning, only a fade between dim and full colour.
  const outer = reduced
    ? { opacity: open.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ scale: 0.85 }] }
    : {
        transform: [
          { scale: open.interpolate({ inputRange: [0, 1], outputRange: [0.42, 1] }) },
          { rotate: open.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '0deg'] }) },
        ],
      };
  const inner = reduced
    ? { opacity: open.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ scale: 0.85 }] }
    : {
        transform: [
          { scale: open.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] }) },
          { rotate: open.interpolate({ inputRange: [0, 1], outputRange: ['10deg', '0deg'] }) },
        ],
      };

  // "1 min" reads "1 minute"; "3 min" and "5 min" read "3 minutes" and "5 minutes".
  const lengthWords = settings.length === 'No timer' ? 'No timer' : settings.length.replace('min', settings.length.startsWith('1 ') ? 'minute' : 'minutes');
  const summary = `${lengthWords} · ${settings.pace.toLowerCase()} pace`;

  return (
    <View style={s.garden}>
      <View style={s.flower} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Animated.View style={[s.layer, outer]}>
          {PETALS.map((deg) => (
            <View key={deg} style={[s.petal, s.petalOuter, { transform: [{ rotate: `${deg}deg` }, { translateY: -48 }] }]} />
          ))}
        </Animated.View>
        <Animated.View style={[s.layer, inner]}>
          {PETALS.map((deg) => (
            <View key={deg} style={[s.petal, s.petalInner, { transform: [{ rotate: `${deg + 22.5}deg` }, { translateY: -30 }] }]} />
          ))}
        </Animated.View>
        <View style={s.centre} />
      </View>

      <View style={s.phase}>
        <LiveMessage text={breath.running ? breath.phaseText : ended ? 'Done' : null} />
      </View>

      <View style={s.action}>
        {breath.running ? (
          <Button label="Stop" variant="secondary" onPress={stop} />
        ) : (
          <Button label={ended ? 'Go again' : 'Start'} onPress={breath.start} />
        )}
      </View>
      <Text style={[playText.muted, s.centred]}>{ended ? summary : `${summary}. Follow the flower if you like, or just watch.`}</Text>
    </View>
  );
}

/** The app's bottom-sheet pattern (as in the activity choice sheet), with two option lists. */
function OptionsSheet({
  visible,
  settings,
  paces,
  running,
  onChange,
  onClose,
}: {
  visible: boolean;
  settings: Settings;
  paces: PaceChoice[];
  running: boolean;
  onChange: (next: Settings) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Close options">
        <Pressable style={s.sheet} onPress={() => {}} accessibilityViewIsModal>
          <Text style={s.sheetTitle} accessibilityRole="header">
            Options
          </Text>

          <Text style={s.label}>Length</Text>
          <OptionPicker
            options={LENGTHS.map((l) => l.label)}
            selected={settings.length}
            onSelect={(length) => onChange({ ...settings, length })}
          />

          <Text style={s.label}>Pace</Text>
          <OptionPicker options={paces} selected={settings.pace} onSelect={(pace) => onChange({ ...settings, pace: pace as PaceChoice })} />

          {running && <Text style={playText.muted}>Changes start with your next session.</Text>}
          <Button label="Close" variant="ghost" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  content: { paddingBottom: spacing.xxl },
  garden: { alignItems: 'center', gap: spacing.lg },
  flower: { width: 240, height: 240, alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute', width: 240, height: 240, alignItems: 'center', justifyContent: 'center' },
  petal: { position: 'absolute', borderWidth: 1.5, borderColor: c.petalEdge },
  petalOuter: { width: 52, height: 110, borderRadius: 26, backgroundColor: c.petalOuter },
  petalInner: { width: 36, height: 72, borderRadius: 18, backgroundColor: c.petalInner },
  centre: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.petalCentre, borderWidth: 1.5, borderColor: c.petalEdge },
  phase: { minHeight: 40, alignItems: 'center' },
  action: { alignSelf: 'stretch' },
  centred: { textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  sheetTitle: { ...typography.title, color: colors.textPrimary, textAlign: 'center' },
  label: { ...typography.heading, color: colors.textPrimary, marginTop: spacing.sm },
});
