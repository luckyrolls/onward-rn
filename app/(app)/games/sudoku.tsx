import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { SUDOKU_DIFFICULTIES, SUDOKU_DISPLAY_NAME, toLocalDateString, type SudokuDifficulty } from '@/vendor/moosii-games/core';
import SudokuGame from '@/components/games/SudokuGame';
import { CantOpen, playColors } from '@/components/play/ui';
import { sudokuFor } from '@/lib/sudokuPuzzles';
import { spacing } from '@/theme';

function isDifficulty(value: unknown): value is SudokuDifficulty {
  return typeof value === 'string' && (SUDOKU_DIFFICULTIES as readonly string[]).includes(value);
}

export default function SudokuScreen() {
  const params = useLocalSearchParams<{ date?: string; difficulty?: string }>();
  const date = typeof params.date === 'string' ? params.date : toLocalDateString(new Date());
  const difficulty = isDifficulty(params.difficulty) ? params.difficulty : 'gentle';
  const found = sudokuFor(date, difficulty);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/games'));

  return (
    <SafeAreaView style={s.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {found.ok ? <SudokuGame key={found.puzzle.puzzle_id} puzzle={found.puzzle} onBack={back} /> : <CantOpen what={SUDOKU_DISPLAY_NAME} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: playColors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
});
