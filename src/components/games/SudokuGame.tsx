import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import {
  SUDOKU_CHECK_NO,
  SUDOKU_CHECK_YES,
  SUDOKU_DISPLAY_NAME,
  SUDOKU_HINT_CLOSE,
  type SudokuDifficulty,
  type SudokuPuzzle,
} from '@/vendor/moosii-games/core';
import { useSudokuGame, type SudokuCell, type SudokuGame as Game, type SudokuHintPanel } from '@/vendor/moosii-games/react';
import { LiveMessage, PlayButton, playColors as c, styles as ui } from '@/components/play/ui';

export const SUDOKU_LEVEL_LABEL: Record<SudokuDifficulty, string> = { gentle: 'Gentle', medium: 'Medium', harder: 'Harder' };

const HINT = '#6a3fb5';
const HINT_BG = '#ece6f7';

/**
 * One Sudoku game. All behaviour comes from the shared useSudokuGame hook; this is layout only.
 * Progress lives in memory, so leaving the screen starts the puzzle over.
 */
export default function SudokuGame({ puzzle, onBack }: { puzzle: SudokuPuzzle; onBack: () => void }) {
  const [width, setWidth] = useState(0);
  // Nothing is sent anywhere yet: Moosies for games arrive with the backend slice.
  const game = useSudokuGame(puzzle);
  const cellSize = width > 0 ? Math.floor((width - 6) / game.size) : 0;
  const rows = Array.from({ length: game.size }, (_, r) => game.cells.slice(r * game.size, (r + 1) * game.size));

  return (
    <View style={s.game} onLayout={(e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
      <Text style={ui.h2} accessibilityRole="header">
        {SUDOKU_DISPLAY_NAME} · {SUDOKU_LEVEL_LABEL[puzzle.difficulty]}
      </Text>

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
        <View style={s.game}>
          <Text style={ui.h2} accessibilityRole="header">
            {game.status === 'solved' ? 'Solved ✓' : 'Done'}
          </Text>
          {game.messageText && <Text style={ui.body}>{game.messageText}</Text>}
          <Text style={s.share} selectable>
            {game.shareText}
          </Text>
          <PlayButton label="← Back to games" onPress={onBack} />
        </View>
      ) : (
        <NumberPad game={game} onBack={onBack} />
      )}
    </View>
  );
}

/** The hint area. The words are one live, accessible group; the buttons sit beside it. No animation. */
function HintPanel({ game, panel }: { game: Game; panel: SudokuHintPanel }) {
  useEffect(() => {
    // Android honours accessibilityLiveRegion; iOS needs an explicit announcement.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(panel.spoken);
  }, [panel.spoken]);
  const check = panel.kind === 'check_offer' || panel.kind === 'check_shown';
  return (
    <View style={[s.hint, check && s.hintCheck]}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={panel.spoken}>
        {panel.title && <Text style={[ui.body, s.bold]}>{panel.title}</Text>}
        {panel.name && <Text style={[ui.body, s.bold, { color: HINT }]}>{panel.name}</Text>}
        {panel.text !== '' && <Text style={ui.body}>{panel.text}</Text>}
      </View>
      <View style={ui.row}>
        {panel.kind === 'check_offer' ? (
          <>
            <PlayButton label={SUDOKU_CHECK_YES} primary onPress={game.showWrongEntry} />
            <PlayButton label={SUDOKU_CHECK_NO} onPress={game.dismissHint} />
          </>
        ) : (
          <PlayButton label={SUDOKU_HINT_CLOSE} onPress={game.dismissHint} />
        )}
      </View>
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
        cell.selected && s.selected,
        cell.conflict && s.conflict,
        cell.hintArea && s.hintArea,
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
            cell.conflict && s.conflictDigit,
            cell.hintReason && s.hintReasonDigit,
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

/** Digits wrap so every button stays at least 44pt. */
function NumberPad({ game, onBack }: { game: Game; onBack: () => void }) {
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
            style={({ pressed }) => [s.padDigit, { width: game.size === 9 ? '18%' : '31%' }, game.notesMode && s.padDigitNotes, pressed && ui.pressed]}
          >
            <Text maxFontSizeMultiplier={1.2} style={[s.padDigitText, game.notesMode && s.padDigitTextNotes]}>
              {d}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={ui.row}>
        <PlayButton label={game.notesMode ? 'Notes: on' : 'Notes: off'} selected={game.notesMode} onPress={game.toggleNotes} />
        <PlayButton label="Clear" onPress={game.clear} />
        <PlayButton label="Undo" onPress={game.undo} disabled={!game.canUndo} />
        <PlayButton label={game.hintButtonLabel} onPress={game.hint} />
        <PlayButton label="Finish it for me" onPress={game.reveal} />
        <PlayButton
          label={game.showConflicts ? 'Show conflicts: on' : 'Show conflicts: off'}
          selected={game.showConflicts}
          onPress={() => game.setShowConflicts(!game.showConflicts)}
        />
        <PlayButton label="← Back" accessibilityLabel={`Back, leave ${SUDOKU_DISPLAY_NAME}`} onPress={onBack} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  game: { gap: 12 },
  grid: { borderWidth: 3, borderColor: c.text, borderRadius: 6, overflow: 'hidden', backgroundColor: c.surface },
  row: { flexDirection: 'row' },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  boxRight: { borderRightWidth: 3, borderRightColor: c.text },
  boxBottom: { borderBottomWidth: 3, borderBottomColor: c.text },
  related: { backgroundColor: '#f1ebe0' },
  same: { backgroundColor: '#dfe8f5' },
  selected: { backgroundColor: '#c9dbf4', borderWidth: 3, borderColor: c.text },
  conflict: { borderStyle: 'dashed', borderWidth: 2, borderColor: c.attention },
  digit: { width: '100%', textAlign: 'center' },
  given: { fontWeight: '800', color: c.text },
  entry: { fontWeight: '400', color: c.entry },
  conflictDigit: { color: c.attention, textDecorationLine: 'underline', textDecorationStyle: 'solid' },
  // Hints: the unit gets a tint and a dotted frame, reasons a thick frame and an underline, the
  // target a ring, and an entry that doesn't fit a thick dotted frame.
  hintArea: { backgroundColor: HINT_BG },
  hintAreaFrame: { position: 'absolute', top: 2, left: 2, right: 2, bottom: 2, borderWidth: 2, borderStyle: 'dotted', borderColor: HINT },
  hintReasonFrame: { position: 'absolute', top: 1, left: 1, right: 1, bottom: 1, borderWidth: 3, borderColor: HINT },
  hintReasonDigit: { textDecorationLine: 'underline', textDecorationColor: HINT },
  hintRing: { position: 'absolute', top: '12%', left: '12%', right: '12%', bottom: '12%', borderWidth: 3, borderColor: HINT },
  doesntFit: { position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderWidth: 4, borderStyle: 'dotted', borderColor: c.attention },
  hint: { gap: 8, padding: 12, borderWidth: 2, borderLeftWidth: 6, borderRadius: 12, borderColor: HINT, backgroundColor: c.surface },
  hintCheck: { borderColor: c.attention, borderStyle: 'dashed' },
  bold: { fontWeight: '700' },
  notes: { flex: 1, width: '100%', flexDirection: 'row', flexWrap: 'wrap', padding: 1 },
  note: { width: '33.3%', textAlign: 'center', fontWeight: '600', color: c.muted },
  pad: { gap: 10 },
  digits: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-start' },
  padDigit: {
    minWidth: 44,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: c.border,
    backgroundColor: c.tile,
  },
  padDigitNotes: { borderStyle: 'dashed' },
  padDigitText: { width: '100%', textAlign: 'center', fontSize: 24, fontWeight: '700', color: c.text },
  padDigitTextNotes: { fontSize: 18, fontWeight: '500' },
  share: { fontSize: 22, lineHeight: 30, color: c.text },
});
