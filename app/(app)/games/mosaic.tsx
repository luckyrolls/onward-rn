import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import {
  MOSAIC_DEFAULT_DIFFICULTY,
  MOSAIC_DIFFICULTY_LABEL,
  MOSAIC_DISPLAY_NAME,
  MOSAIC_MAKE_EASIER,
  MOSAIC_MAKE_HARDER,
  MOSAIC_OPTIONS_LABEL,
  mosaicLevelChoices,
  toLocalDateString,
  type MosaicDifficulty,
} from '@/vendor/moosii-games/core';
import MosaicGame from '@/components/games/MosaicGame';
import Button from '@/components/ui/Button';
import { CantOpen, HeaderAction, PlayHeader, playText } from '@/components/play/ui';
import { mosaicDifficultiesFor, mosaicFor } from '@/lib/mosaicPuzzles';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * Mosaic opens straight on today's medium puzzle: there is no level picker. The header's
 * Options offers one step each way ("Make it harder", "Make it easier"), in the engine's
 * wording and among the levels that have a puzzle for the date.
 *
 * Every level opened stays mounted, hidden while it isn't showing, so switching level and back
 * finds the board as it was left. That lasts for this visit only: nothing is stored.
 */
export default function MosaicScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = typeof params.date === 'string' ? params.date : toLocalDateString(new Date());
  const back = () => (router.canGoBack() ? router.back() : router.replace('/games'));

  const available = mosaicDifficultiesFor(date);
  const [level, setLevel] = useState<MosaicDifficulty>(() =>
    available.includes(MOSAIC_DEFAULT_DIFFICULTY) ? MOSAIC_DEFAULT_DIFFICULTY : (available[0] ?? MOSAIC_DEFAULT_DIFFICULTY),
  );
  const [opened, setOpened] = useState<MosaicDifficulty[]>([level]);
  const [optionsOpen, setOptionsOpen] = useState(false);

  const choices = mosaicLevelChoices(level, available);
  const hasChoices = choices.harder !== null || choices.easier !== null;
  const go = (to: MosaicDifficulty) => {
    setOptionsOpen(false);
    setLevel(to);
    setOpened((list) => (list.includes(to) ? list : [...list, to]));
  };

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <PlayHeader
        title={available.length > 0 ? `${MOSAIC_DISPLAY_NAME} · ${MOSAIC_DIFFICULTY_LABEL[level]}` : MOSAIC_DISPLAY_NAME}
        onBack={back}
        right={
          hasChoices ? (
            <HeaderAction
              label={MOSAIC_OPTIONS_LABEL}
              accessibilityLabel={`${MOSAIC_OPTIONS_LABEL}: make it harder or easier`}
              onPress={() => setOptionsOpen(true)}
            />
          ) : undefined
        }
      />
      <ScrollView style={s.scroll} contentContainerStyle={s.content}>
        {available.length === 0 ? (
          <Text style={playText.body}>New puzzles are on the way. Please update the app to get them.</Text>
        ) : (
          opened.map((d) => {
            const showing = d === level;
            return (
              <View
                key={d}
                style={showing ? undefined : s.hidden}
                accessibilityElementsHidden={!showing}
                importantForAccessibility={showing ? 'auto' : 'no-hide-descendants'}
              >
                <Level date={date} difficulty={d} onBack={back} />
              </View>
            );
          })
        )}
      </ScrollView>

      {/* The app's bottom-sheet pattern, as on Breathing Garden's Options. */}
      <Modal visible={optionsOpen} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setOptionsOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOptionsOpen(false)} accessibilityLabel="Close options">
          <Pressable style={s.sheet} onPress={() => {}} accessibilityViewIsModal>
            <Text style={s.sheetTitle} accessibilityRole="header">
              {MOSAIC_OPTIONS_LABEL}
            </Text>
            {choices.harder !== null && <LevelChoice label={MOSAIC_MAKE_HARDER} to={choices.harder} onChoose={go} />}
            {choices.easier !== null && <LevelChoice label={MOSAIC_MAKE_EASIER} to={choices.easier} onChoose={go} />}
            <Text style={playText.muted}>Your place in this puzzle is kept if you come back to it.</Text>
            <Button label="Close" variant="ghost" onPress={() => setOptionsOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function LevelChoice({ label, to, onChoose }: { label: string; to: MosaicDifficulty; onChoose: (to: MosaicDifficulty) => void }) {
  return (
    <Button
      label={label}
      variant="secondary"
      accessibilityLabel={`${label}: ${MOSAIC_DIFFICULTY_LABEL[to]}`}
      onPress={() => onChoose(to)}
    />
  );
}

function Level({ date, difficulty, onBack }: { date: string; difficulty: MosaicDifficulty; onBack: () => void }) {
  const found = mosaicFor(date, difficulty);
  return found.ok ? <MosaicGame key={found.puzzle.puzzle_id} puzzle={found.puzzle} onBack={onBack} /> : <CantOpen what={MOSAIC_DISPLAY_NAME} />;
}

const s = StyleSheet.create({
  // The header bar is the primary colour, so the safe area above it is too, as on the lesson screen.
  screen: { flex: 1, backgroundColor: colors.primary },
  scroll: { flex: 1, backgroundColor: colors.background },
  // 16 a side, as on Sudoku: on a phone 375 wide that leaves 343 for the board.
  content: { padding: spacing.lg, paddingBottom: spacing.xxl * 2 },
  hidden: { display: 'none' },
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
});
