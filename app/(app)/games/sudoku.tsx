import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Grid3x3 } from 'lucide-react-native';
import { SUDOKU_DIFFICULTIES, SUDOKU_DISPLAY_NAME, toLocalDateString, type SudokuDifficulty } from '@/vendor/moosii-games/core';
import SudokuGame, { SUDOKU_LEVEL_LABEL } from '@/components/games/SudokuGame';
import { CantOpen, PlayCard, PlayHeader, playText } from '@/components/play/ui';
import { sudokuDifficultiesFor, sudokuFor } from '@/lib/sudokuPuzzles';
import { colors, spacing } from '@/theme';

const LEVEL_DETAIL: Record<SudokuDifficulty, string> = {
  gentle: 'A small 6 × 6 grid.',
  medium: 'A 9 × 9 grid.',
  harder: 'A 9 × 9 grid that needs a trickier step.',
};

function isDifficulty(value: unknown): value is SudokuDifficulty {
  return typeof value === 'string' && (SUDOKU_DIFFICULTIES as readonly string[]).includes(value);
}

/** Without a level: pick one of today's three. With a level: play it. */
export default function SudokuScreen() {
  const params = useLocalSearchParams<{ date?: string; difficulty?: string }>();
  const date = typeof params.date === 'string' ? params.date : toLocalDateString(new Date());
  const difficulty = isDifficulty(params.difficulty) ? params.difficulty : null;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/games'));

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <PlayHeader title={difficulty ? `${SUDOKU_DISPLAY_NAME} · ${SUDOKU_LEVEL_LABEL[difficulty]}` : SUDOKU_DISPLAY_NAME} onBack={back} />
      <ScrollView style={s.scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {difficulty ? <Game date={date} difficulty={difficulty} onBack={back} /> : <Levels date={date} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function Levels({ date }: { date: string }) {
  const levels = sudokuDifficultiesFor(date);
  if (levels.length === 0) {
    return <Text style={playText.body}>New puzzles are on the way. Please update the app to get them.</Text>;
  }
  return (
    <View style={s.levels}>
      <Text style={playText.muted}>Today’s puzzles. Pick a level.</Text>
      {levels.map((level) => (
        <PlayCard
          key={level}
          icon={<Grid3x3 color={colors.primary} size={28} strokeWidth={1.5} />}
          title={SUDOKU_LEVEL_LABEL[level]}
          description={LEVEL_DETAIL[level]}
          onPress={() => router.push({ pathname: '/games/sudoku', params: { date, difficulty: level } })}
        />
      ))}
    </View>
  );
}

function Game({ date, difficulty, onBack }: { date: string; difficulty: SudokuDifficulty; onBack: () => void }) {
  const found = sudokuFor(date, difficulty);
  return found.ok ? <SudokuGame key={found.puzzle.puzzle_id} puzzle={found.puzzle} onBack={onBack} /> : <CantOpen what={SUDOKU_DISPLAY_NAME} />;
}

const s = StyleSheet.create({
  // The header bar is the primary colour, so the safe area above it is too, as on the lesson screen.
  screen: { flex: 1, backgroundColor: colors.primary },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl * 2 },
  levels: { gap: spacing.md },
});
