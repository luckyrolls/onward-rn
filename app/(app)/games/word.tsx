import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { WORD_DISPLAY_NAME, toLocalDateString } from '@/vendor/moosii-games/core';
import WordGame from '@/components/games/WordGame';
import { PlayHeader, playText } from '@/components/play/ui';
import { wordPuzzleFor } from '@/lib/wordPuzzles';
import { colors, spacing } from '@/theme';

export default function WordScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const date = typeof params.date === 'string' ? params.date : toLocalDateString(new Date());
  const puzzle = wordPuzzleFor(date);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/games'));

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <PlayHeader title={WORD_DISPLAY_NAME} onBack={back} />
      <ScrollView style={s.scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {puzzle ? (
          <WordGame key={`${puzzle.puzzle_id}|${date}`} puzzle={puzzle} onBack={back} />
        ) : (
          <Text style={playText.body}>There’s no word today. Please check back tomorrow.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  // The header bar is the primary colour, so the safe area above it is too, as on the lesson screen.
  screen: { flex: 1, backgroundColor: colors.primary },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl * 2 },
});
