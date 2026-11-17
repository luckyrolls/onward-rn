import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { SUDOKU_DISPLAY_NAME, toLocalDateString } from '@/vendor/moosii-games/core';
import { SUDOKU_LEVEL_LABEL } from '@/components/games/SudokuGame';
import { PlayButton, playColors, styles as ui } from '@/components/play/ui';
import { sudokuDifficultiesFor } from '@/lib/sudokuPuzzles';
import { radius, spacing } from '@/theme';

/** Daily Games. Sudoku for now; the other games arrive once the backend serves their puzzles. */
export default function Games() {
  const today = toLocalDateString(new Date());
  const levels = sudokuDifficultiesFor(today);

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={ui.h2} accessibilityRole="header">
          Daily Games
        </Text>
        <Text style={ui.muted}>A new puzzle every day. Play at your own pace.</Text>

        <View style={s.card}>
          <Text style={ui.h3} accessibilityRole="header">
            {SUDOKU_DISPLAY_NAME}
          </Text>
          {levels.length > 0 ? (
            <>
              <Text style={ui.body}>Today’s puzzles. Pick a level.</Text>
              <View style={ui.row}>
                {levels.map((level) => (
                  <PlayButton
                    key={level}
                    label={SUDOKU_LEVEL_LABEL[level]}
                    accessibilityLabel={`${SUDOKU_DISPLAY_NAME}, ${SUDOKU_LEVEL_LABEL[level]}`}
                    onPress={() => router.push({ pathname: '/games/sudoku', params: { date: today, difficulty: level } })}
                  />
                ))}
              </View>
            </>
          ) : (
            <Text style={ui.body}>New puzzles are on the way. Please update the app to get them.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: playColors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: playColors.border,
    backgroundColor: playColors.surface,
  },
});
