import { useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { describeGuess, type LetterMark, type WordPuzzle } from '@/vendor/moosii-games/core';
import { useWordGame, type WordGame as Game } from '@/vendor/moosii-games/react';
import Button from '@/components/ui/Button';
import { LiveMessage, MIN_TAP, playColors as c, playText } from '@/components/play/ui';
import { isValidWordFor } from '@/lib/wordList';
import { radius, spacing, typography } from '@/theme';

const GAP = 6;
/** Standard rows, used only when ten keys fit at 44pt or more. */
const WIDE_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
/** QWERTY halves stacked five wide, so every key stays at least 44pt on a phone. */
const STACKED_ROWS = ['QWERT', 'YUIOP', 'ASDFG', 'HJKL', 'ZXCVB', 'NM'];
const MARK_WORD: Record<LetterMark, string> = { in_place: 'in place', elsewhere: 'elsewhere', absent: 'not in the word' };

/** Which keyboard fits a width, and how wide each key is. Exported for the layout check. */
export function keyboardLayout(width: number): { rows: string[]; keyWidth: number } {
  const wideKey = Math.floor((width - 9 * GAP) / 10);
  if (wideKey >= MIN_TAP) return { rows: WIDE_ROWS, keyWidth: wideKey };
  return { rows: STACKED_ROWS, keyWidth: Math.floor((width - 4 * GAP) / 5) };
}

/**
 * Word of the Day. All behaviour comes from the shared useWordGame hook; this is layout only.
 * Unlimited guesses; the answer is always accepted. Nothing is sent anywhere.
 */
export default function WordGame({ puzzle, onBack }: { puzzle: WordPuzzle; onBack: () => void }) {
  const isValidWord = useMemo(() => isValidWordFor(puzzle.answer.length), [puzzle.answer.length]);
  const game = useWordGame(puzzle, { isValidWord, maxGuesses: null });
  const [width, setWidth] = useState(0);
  const cell = width > 0 ? Math.min(52, Math.floor((width - (game.answerLength - 1) * GAP) / game.answerLength)) : 0;

  return (
    <View style={s.game} onLayout={(e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
      <Text style={playText.muted} accessibilityLabel="Marks: filled circle, in place. Ring, elsewhere in the word. Dash, not in the word.">
        ● in place · ○ elsewhere · – not in the word
      </Text>

      {game.hint !== null && (
        <View style={s.hint}>
          <Text style={playText.body}>
            <Text style={s.bold}>Hint: </Text>
            {game.hint}
          </Text>
        </View>
      )}

      {cell > 0 && (
        <View style={s.grid}>
          {game.guesses.map((g, i) => (
            <View key={`${g.word}-${i}`} style={s.gridRow} accessible accessibilityLabel={describeGuess(g, i + 1)}>
              {[...g.word].map((letter, j) => (
                <Cell key={j} letter={letter} mark={g.marks[j]} size={cell} />
              ))}
            </View>
          ))}
          {!game.isComplete && (
            <View
              style={s.gridRow}
              accessible
              accessibilityLabel={`Current guess: ${[...game.current].join(' ') || 'empty'}. ${game.current.length} of ${game.answerLength} letters.`}
            >
              {Array.from({ length: game.answerLength }, (_, j) => (
                <Cell key={j} letter={game.current[j] ?? ''} size={cell} />
              ))}
            </View>
          )}
        </View>
      )}

      <LiveMessage text={game.isComplete ? null : game.messageText} />

      {game.isComplete ? <Finished game={game} onBack={onBack} /> : width > 0 && <Keyboard game={game} width={width} />}
    </View>
  );
}

function Keyboard({ game, width }: { game: Game; width: number }) {
  const { rows, keyWidth } = keyboardLayout(width);
  return (
    <View style={s.keyboard}>
      {rows.map((row) => (
        <View key={row} style={s.keyRow}>
          {[...row].map((letter) => {
            const mark = game.letterMarks[letter];
            return (
              <Pressable
                key={letter}
                onPress={() => game.typeLetter(letter)}
                accessibilityRole="button"
                accessibilityLabel={mark ? `${letter}, ${MARK_WORD[mark]}` : letter}
                style={({ pressed }) => [s.key, { width: keyWidth }, mark && keyStyle[mark], pressed && s.keyPressed]}
              >
                {/* Full width + centred: a shrink-wrapped narrow glyph ("I") can be clipped to
                    nothing on iOS. See moosii-games CLAUDE.md, "Known iOS pitfalls". */}
                <Text maxFontSizeMultiplier={1.3} style={[s.keyText, mark && keyTextStyle[mark]]}>
                  {letter}
                  {mark === 'absent' ? ' –' : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={s.actionRow}>
        <View style={s.action}>
          <Button label="Delete" variant="secondary" compact accessibilityLabel="Delete letter" onPress={game.deleteLetter} />
        </View>
        <View style={s.action}>
          <Button label="Enter" compact accessibilityLabel="Enter guess" onPress={game.submit} />
        </View>
      </View>
      <View style={s.actionRow}>
        <View style={s.action}>
          <Button label={game.hintShown ? 'Hint shown' : 'Hint'} variant="secondary" compact onPress={game.showHint} disabled={game.hintShown} />
        </View>
        <View style={s.action}>
          <Button label="Show answer" variant="ghost" compact onPress={game.reveal} />
        </View>
      </View>
    </View>
  );
}

/** A calm end: the word, its takeaway up front, and the share text. No lesson link in the trial. */
function Finished({ game, onBack }: { game: Game; onBack: () => void }) {
  const share = () => {
    if (game.shareText) Share.share({ message: game.shareText }).catch(() => {});
  };
  return (
    <View style={s.finished}>
      <Text style={playText.title} accessibilityRole="header">
        {game.status === 'solved' ? 'Solved' : 'Answer shown'}
      </Text>
      <Text style={s.answer} accessibilityLabel={`The word: ${game.answer ?? ''}`}>
        {game.answer}
      </Text>
      <View style={s.takeaway}>
        <Text style={s.takeawayText}>{game.takeaway}</Text>
      </View>
      {game.messageText && <Text style={playText.muted}>{game.messageText}</Text>}
      <Text style={s.share} selectable accessibilityLabel="Your result">
        {game.shareText}
      </Text>
      <Button label="Share result" variant="secondary" onPress={share} />
      <Button label="Back to games" variant="ghost" onPress={onBack} />
    </View>
  );
}

function Cell({ letter, mark, size }: { letter: string; mark?: LetterMark; size: number }) {
  const disc = size - 8;
  return (
    <View style={[s.cell, { width: size, height: size }, mark === 'absent' && s.cellAbsent]}>
      <View
        style={[
          s.disc,
          { width: disc, height: disc, borderRadius: disc / 2 },
          mark === 'in_place' && s.discInPlace,
          mark === 'elsewhere' && s.discElsewhere,
        ]}
      >
        {/* Full width + centred, for the same iOS narrow-glyph reason as the keys. */}
        <Text
          maxFontSizeMultiplier={1.2}
          style={[s.cellText, { fontSize: Math.min(24, Math.round(size * 0.5)) }, mark === 'in_place' && s.cellTextOnFill, mark === 'absent' && s.cellTextMuted]}
        >
          {letter}
        </Text>
      </View>
      {mark === 'absent' && <View style={s.dash} />}
    </View>
  );
}

// In place: a filled primary-colour circle. Elsewhere: a red ring. Absent: a muted, dashed cell with
// a dash. Each pairs a shape with its colour. No flip or other animation, so nothing moves.
const keyStyle = StyleSheet.create({
  in_place: { backgroundColor: c.primary, borderColor: c.primary },
  elsewhere: { borderColor: c.attention, borderWidth: 3 },
  absent: { backgroundColor: c.background, borderStyle: 'dashed' },
});
const keyTextStyle = StyleSheet.create({
  in_place: { color: c.textOnDark },
  elsewhere: { color: c.textPrimary },
  absent: { color: c.textSecondary, textDecorationLine: 'line-through', fontWeight: '500' },
});

const s = StyleSheet.create({
  game: { gap: spacing.md },
  bold: { fontWeight: '700' },
  hint: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.line, backgroundColor: c.surface },
  grid: { gap: GAP, alignItems: 'center' },
  gridRow: { flexDirection: 'row', gap: GAP },
  cell: {
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: c.hairline,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellAbsent: { backgroundColor: c.background, borderStyle: 'dashed', borderColor: c.textSecondary },
  disc: { alignItems: 'center', justifyContent: 'center' },
  discInPlace: { backgroundColor: c.primary },
  discElsewhere: { borderWidth: 4, borderColor: c.attention },
  cellText: { width: '100%', textAlign: 'center', fontWeight: '700', color: c.textPrimary },
  cellTextOnFill: { color: c.textOnDark },
  cellTextMuted: { color: c.textSecondary },
  dash: { position: 'absolute', bottom: 4, width: 14, height: 3, borderRadius: 2, backgroundColor: c.textSecondary },
  keyboard: { gap: GAP },
  keyRow: { flexDirection: 'row', justifyContent: 'center', gap: GAP },
  key: {
    minWidth: MIN_TAP,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: { backgroundColor: c.accentBackground },
  keyText: { width: '100%', textAlign: 'center', fontSize: 18, fontWeight: '700', color: c.textPrimary },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  finished: { gap: spacing.md },
  answer: { fontSize: 32, fontWeight: '800', letterSpacing: 6, color: c.textPrimary, textAlign: 'center' },
  takeaway: {
    padding: spacing.lg,
    borderLeftWidth: 6,
    borderLeftColor: c.primary,
    borderRadius: radius.md,
    backgroundColor: c.surface,
  },
  takeawayText: { ...typography.title, color: c.textPrimary },
  share: { fontSize: 24, lineHeight: 32, textAlign: 'center' },
});
