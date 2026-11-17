import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import {
  SUDOKU_CHECK_NO,
  SUDOKU_CHECK_YES,
  SUDOKU_HINT_CLOSE,
  type SudokuDifficulty,
  type SudokuPuzzle,
} from '@/vendor/moosii-games/core';
import { useSudokuGame, type SudokuCell, type SudokuGame as Game, type SudokuHintPanel } from '@/vendor/moosii-games/react';
import Button from '@/components/ui/Button';
import { LiveMessage, playColors as c, playText, ToggleChip } from '@/components/play/ui';
import { radius, spacing, typography } from '@/theme';

export const SUDOKU_LEVEL_LABEL: Record<SudokuDifficulty, string> = { gentle: 'Gentle', medium: 'Medium', harder: 'Harder' };

/**
 * One Sudoku game. All behaviour comes from the shared useSudokuGame hook; this is layout only.
 * Progress lives in memory, so leaving the screen starts the puzzle over. The screen's header
 * carries the way back.
 */
export default function SudokuGame({ puzzle, onBack }: { puzzle: SudokuPuzzle; onBack: () => void }) {
  const [width, setWidth] = useState(0);
  // Nothing is sent anywhere yet: Moosies for games arrive with the backend slice.
  const game = useSudokuGame(puzzle);
  const cellSize = width > 0 ? Math.floor((width - 6) / game.size) : 0;
  const rows = Array.from({ length: game.size }, (_, r) => game.cells.slice(r * game.size, (r + 1) * game.size));

  return (
    <View style={s.game} onLayout={(e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
      {cellSize > 0 && (
        <View style={[s.grid, { width: cellSize * game.size + 6 }]}>
          {rows.map((row, r) => (
            <View key={r} style={s.row}>
              {row.map((cell) => (
                <Cell key={cell.cell} cell={cell} game={game} size={cellSize} />
              ))}
            </View>
          ))}
        </View>
      )}

      <LiveMessage text={game.isComplete ? null : game.messageText} />
      {!game.isComplete && game.hintPanel && <HintPanel game={game} panel={game.hintPanel} />}

      {game.isComplete ? (
        <View style={s.card}>
          <Text style={playText.title} accessibilityRole="header">
            {game.status === 'solved' ? 'Solved ✓' : 'Done'}
          </Text>
          {game.messageText && <Text style={playText.body}>{game.messageText}</Text>}
          <Text style={s.share} selectable>
            {game.shareText}
          </Text>
          <Button label="Back to games" variant="secondary" onPress={onBack} />
        </View>
      ) : (
        <NumberPad game={game} />
      )}
    </View>
  );
}

/** The hint area. The words are one live, accessible group; the buttons sit below it. No animation. */
function HintPanel({ game, panel }: { game: Game; panel: SudokuHintPanel }) {
  useEffect(() => {
    // Android honours accessibilityLiveRegion; iOS needs an explicit announcement.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(panel.spoken);
  }, [panel.spoken]);
  const check = panel.kind === 'check_offer' || panel.kind === 'check_shown';
  return (
    <View style={[s.card, s.hint, check && s.hintCheck]}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={panel.spoken} style={s.hintWords}>
        {panel.title && <Text style={playText.heading}>{panel.title}</Text>}
        {panel.name && <Text style={[playText.body, s.hintName]}>{panel.name}</Text>}
        {panel.text !== '' && <Text style={playText.body}>{panel.text}</Text>}
      </View>
      {panel.kind === 'check_offer' ? (
        <View style={s.buttonRow}>
          <Button label={SUDOKU_CHECK_YES} compact onPress={game.showWrongEntry} />
          <Button label={SUDOKU_CHECK_NO} variant="secondary" compact onPress={game.dismissHint} />
        </View>
      ) : (
        <Button label={SUDOKU_HINT_CLOSE} variant="ghost" compact onPress={game.dismissHint} />
      )}
    </View>
  );
}

function Cell({ cell, game, size }: { cell: SudokuCell; game: Game; size: number }) {
  const boxRight = (cell.col + 1) % game.boxCols === 0 && cell.col !== game.size - 1;
  const boxBottom = (cell.row + 1) % game.boxRows === 0 && cell.row !== game.size - 1;
  const digitSize = game.size === 9 ? 22 : 30;
  return (
    <Pressable
      onPress={() => game.select(cell.cell)}
      disabled={game.isComplete}
      accessibilityRole="button"
      accessibilityLabel={cell.label}
      accessibilityState={{ selected: cell.selected }}
      style={[
        s.cell,
        { width: size, height: size },
        boxRight && s.boxRight,
        boxBottom && s.boxBottom,
        cell.related && s.related,
        cell.sameDigit && s.same,
        cell.hintArea && s.hintArea,
        cell.selected && s.selected,
        cell.conflict && s.conflict,
      ]}
    >
      {/* Hint marks are separate frames with uniform borders (iOS draws dotted borders only when
          every side matches), so each has a shape as well as a colour. */}
      {cell.hintArea && !cell.hintReason && !cell.doesntFit && <View pointerEvents="none" style={s.hintAreaFrame} />}
      {cell.hintReason && <View pointerEvents="none" style={s.hintReasonFrame} />}
      {cell.hintTarget && <View pointerEvents="none" style={[s.hintRing, { borderRadius: size / 2 }]} />}
      {cell.doesntFit && <View pointerEvents="none" style={s.doesntFit} />}
      {cell.digit !== 0 ? (
        // Full width + centred: a shrink-wrapped narrow glyph (a bold 1) can be clipped on iOS.
        <Text
          maxFontSizeMultiplier={1.2}
          style={[
            s.digit,
            { fontSize: digitSize },
            cell.given ? s.given : s.entry,
            cell.conflict && s.underlined,
            cell.hintReason && s.underlined,
          ]}
        >
          {cell.digit}
        </Text>
      ) : (
        <View style={s.notes}>
          {cell.notes.length > 0 &&
            Array.from({ length: game.size }, (_, i) => (
              <Text key={i} maxFontSizeMultiplier={1} style={[s.note, { fontSize: game.size === 9 ? 10 : 14 }]}>
                {cell.notes.includes(i + 1) ? i + 1 : ' '}
              </Text>
            ))}
        </View>
      )}
    </Pressable>
  );
}

/** Digits wrap so every key stays at least 44pt. */
function NumberPad({ game }: { game: Game }) {
  const digits = Array.from({ length: game.size }, (_, i) => i + 1);
  return (
    <View style={s.pad}>
      <View style={s.digits}>
        {digits.map((d) => (
          <Pressable
            key={d}
            onPress={() => game.enter(d)}
            accessibilityRole="button"
            accessibilityLabel={game.notesMode ? `Note ${d}` : `${d}`}
            style={({ pressed }) => [s.key, { width: game.size === 9 ? '18%' : '31%' }, game.notesMode && s.keyNotes, pressed && s.keyPressed]}
          >
            <Text maxFontSizeMultiplier={1.2} style={[s.keyText, game.notesMode && s.keyTextNotes]}>
              {d}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={s.buttonRow}>
        <ToggleChip label="Notes" on={game.notesMode} onPress={game.toggleNotes} />
        <Button label="Clear" variant="secondary" compact onPress={game.clear} />
        <Button label="Undo" variant="secondary" compact onPress={game.undo} disabled={!game.canUndo} />
        <Button label={game.hintButtonLabel} variant="secondary" compact onPress={game.hint} />
      </View>
      <View style={s.buttonRow}>
        <ToggleChip label="Show conflicts" on={game.showConflicts} onPress={() => game.setShowConflicts(!game.showConflicts)} />
        <Button label="Finish it for me" variant="ghost" compact onPress={game.reveal} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  game: { gap: spacing.md },
  grid: { borderWidth: 3, borderColor: c.line, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: c.surface, alignSelf: 'center' },
  row: { flexDirection: 'row' },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: c.hairline,
    backgroundColor: c.surface,
  },
  boxRight: { borderRightWidth: 3, borderRightColor: c.line },
  boxBottom: { borderBottomWidth: 3, borderBottomColor: c.line },
  related: { backgroundColor: c.related },
  same: { backgroundColor: c.same },
  selected: { backgroundColor: c.selected, borderWidth: 3, borderColor: c.line },
  // Conflicts: a dashed red-orange frame and an underline, never colour alone.
  conflict: { borderStyle: 'dashed', borderWidth: 2, borderColor: c.attention },
  digit: { width: '100%', textAlign: 'center' },
  // Givens and entries differ by weight first, then colour.
  given: { fontWeight: '800', color: c.textPrimary },
  entry: { fontWeight: '400', color: c.textSecondary },
  underlined: { textDecorationLine: 'underline', textDecorationStyle: 'solid', textDecorationColor: c.textPrimary },
  // Hints: the unit gets a wash and a dotted frame, reasons a solid frame and an underline, the
  // target a ring, and an entry that doesn't fit a thick dotted red-orange frame.
  hintArea: { backgroundColor: c.hintWash },
  hintAreaFrame: { position: 'absolute', top: 2, left: 2, right: 2, bottom: 2, borderWidth: 2, borderStyle: 'dotted', borderColor: c.hint },
  hintReasonFrame: { position: 'absolute', top: 1, left: 1, right: 1, bottom: 1, borderWidth: 3, borderColor: c.hint },
  hintRing: { position: 'absolute', top: '12%', left: '12%', right: '12%', bottom: '12%', borderWidth: 3, borderColor: c.hint },
  doesntFit: { position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderWidth: 4, borderStyle: 'dotted', borderColor: c.attention },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  hint: { borderLeftWidth: 6, borderLeftColor: c.hint },
  hintCheck: { borderLeftColor: c.attention, borderWidth: 2, borderStyle: 'dashed', borderColor: c.attention, borderLeftWidth: 6 },
  hintWords: { gap: spacing.xs },
  hintName: { fontWeight: '700' },
  notes: { flex: 1, width: '100%', flexDirection: 'row', flexWrap: 'wrap', padding: 1 },
  note: { width: '33.3%', textAlign: 'center', fontWeight: '600', color: c.textSecondary },
  pad: { gap: spacing.md },
  digits: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  key: {
    minWidth: 44,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
  },
  keyNotes: { borderStyle: 'dashed', backgroundColor: c.key },
  keyPressed: { backgroundColor: c.accentBackground },
  keyText: { width: '100%', textAlign: 'center', fontSize: 24, fontWeight: '700', color: c.textPrimary },
  keyTextNotes: { fontSize: 18, fontWeight: '500' },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  share: { ...typography.title, color: c.textPrimary },
});
