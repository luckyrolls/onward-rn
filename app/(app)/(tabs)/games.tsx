import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Grid3x3 } from 'lucide-react-native';
import { SUDOKU_DISPLAY_NAME, toLocalDateString } from '@/vendor/moosii-games/core';
import { PlayCard, PlayTabHeader, playText } from '@/components/play/ui';
import { sudokuDifficultiesFor } from '@/lib/sudokuPuzzles';
import { colors, spacing } from '@/theme';

/** Daily Games: a list of the games on offer. Sudoku is the only one until the backend serves more. */
export default function Games() {
  const today = toLocalDateString(new Date());
  const hasSudoku = sudokuDifficultiesFor(today).length > 0;

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <PlayTabHeader title="Daily Games" />
      <ScrollView style={s.scroll} contentContainerStyle={s.content}>
        <Text style={playText.muted}>A new puzzle every day. Play at your own pace.</Text>
        <PlayCard
          icon={<Grid3x3 color={colors.primary} size={28} strokeWidth={1.5} />}
          title={SUDOKU_DISPLAY_NAME}
          description={hasSudoku ? 'Today’s puzzle, in three levels.' : 'New puzzles are on the way. Please update the app.'}
          onPress={() => router.push({ pathname: '/games/sudoku', params: { date: today } })}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.md },
});
