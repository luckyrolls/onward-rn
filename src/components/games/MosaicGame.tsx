import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Check, Lock } from 'lucide-react-native';
import {
  MOSAIC_HINT_CLOSE,
  MOSAIC_IN_THE_WAY_NO,
  MOSAIC_IN_THE_WAY_YES,
  type MosaicPuzzle,
} from '@/vendor/moosii-games/core';
import {
  useMosaicGame,
  type MosaicBoardCell,
  type MosaicGame as Game,
  type MosaicHintPanel,
  type MosaicTrayTile,
} from '@/vendor/moosii-games/react';
import Button from '@/components/ui/Button';
import { useReduceMotion } from '@/components/moment/platform';
import { LiveMessage, MIN_TAP, playColors as c, playText } from '@/components/play/ui';
import { MOSAIC_SLOT_COLOURS } from '@/lib/mosaicColours';
import { radius, spacing, typography } from '@/theme';

/** How strongly the design shows through a square with no tile on it yet. */
const FAINT = 0.26;
/** A tile's outline on the board, and the frame around the board (3 each side). */
const OUTLINE_WIDTH = 3;
const TRAY_SQUARE = 22;

/**
 * One Mosaic game. All behaviour comes from the shared useMosaicGame hook; this is layout only.
 * Tiles turn (they never flip) and any complete fit counts, both of which are the engine's rules.
 * Nothing is sent anywhere and nothing is stored: no points, no saved completion, and leaving
 * the screen starts the puzzle over. The screen's header carries the way back and the Options.
 */
export default function MosaicGame({ puzzle, onBack }: { puzzle: MosaicPuzzle; onBack: () => void }) {
  const [width, setWidth] = useState(0);
  const game = useMosaicGame(puzzle);
  const reduced = useReduceMotion();
  const cellSize = width > 0 ? Math.floor((width - OUTLINE_WIDTH * 2) / game.cols) : 0;
  const rows = Array.from({ length: game.rows }, (_, r) => game.cells.slice(r * game.cols, (r + 1) * game.cols));

  // Tile outlines fade when the mosaic is finished, leaving the picture; under Reduce Motion
  // they go at once.
  const [outline] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!game.isComplete) return;
    if (reduced) {
      outline.setValue(0);
      return;
    }
    const fade = Animated.timing(outline, { toValue: 0, duration: 700, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [game.isComplete, reduced, outline]);

  // A clue tile shows its padlock once, on its first square.
  const firstSquare = new Map<number, number>();
  for (const cell of game.cells) {
    if (cell.tile !== null && !firstSquare.has(cell.tile)) firstSquare.set(cell.tile, cell.cell);
  }

  return (
    <View style={s.game} onLayout={(e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
      {!game.isComplete && (
        <Text style={playText.muted}>
          Pick a tile, turn it if you like, then tap a square to place its dot there. Tap a placed tile to lift it.
        </Text>
      )}

      {cellSize > 0 && (
        <View style={[s.board, { width: cellSize * game.cols + OUTLINE_WIDTH * 2 }]}>
          {rows.map((row, r) => (
            <View key={r} style={s.row}>
              {row.map((cell) => (
                <Square
                  key={cell.cell}
                  cell={cell}
                  size={cellSize}
                  outline={outline}
                  showLock={cell.locked && cell.tile !== null && firstSquare.get(cell.tile) === cell.cell}
                  onPress={() => game.tapCell(cell.cell)}
                  disabled={game.isComplete}
                />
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
            {game.status === 'solved' ? 'Finished ✓' : 'Done'}
          </Text>
          {game.messageText && <Text style={playText.body}>{game.messageText}</Text>}
          <Text style={s.share} selectable>
            {game.shareText}
          </Text>
          <Button label="Back to games" variant="secondary" onPress={onBack} />
        </View>
      ) : (
        <>
          <View style={s.tray} accessibilityLabel="Your tiles">
            {game.tray.map((tile) => (
              <TrayTile key={tile.tile} tile={tile} onPress={() => game.selectTile(tile.tile)} />
            ))}
          </View>
          <View style={s.buttonRow}>
            <Button label="Rotate" accessibilityLabel="Rotate the picked tile" compact disabled={game.selected === null} onPress={game.rotate} />
            <Button label="Undo" variant="secondary" compact disabled={!game.canUndo} onPress={game.undo} />
            <Button label={game.hintButtonLabel} variant="secondary" compact onPress={game.hint} />
          </View>
          <View style={s.buttonRow}>
            <Button label="Finish it for me" variant="ghost" compact onPress={game.reveal} />
          </View>
        </>
      )}
    </View>
  );
}

/** The hint area. The words are one live, accessible group; the buttons sit below it. No animation. */
function HintPanel({ game, panel }: { game: Game; panel: MosaicHintPanel }) {
  useEffect(() => {
    // Android honours accessibilityLiveRegion; iOS needs an explicit announcement.
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(panel.spoken);
  }, [panel.spoken]);
  const inTheWay = panel.kind === 'in_the_way_offer' || panel.kind === 'in_the_way_shown';
  return (
    <View style={[s.card, s.hint, inTheWay && s.hintInTheWay]}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={panel.spoken} style={s.hintWords}>
        {panel.title && <Text style={playText.heading}>{panel.title}</Text>}
        {panel.text !== '' && <Text style={playText.body}>{panel.text}</Text>}
      </View>
      {panel.kind === 'in_the_way_offer' ? (
        <View style={s.buttonRow}>
          <Button label={MOSAIC_IN_THE_WAY_YES} compact onPress={game.showInTheWay} />
          <Button label={MOSAIC_IN_THE_WAY_NO} variant="secondary" compact onPress={game.dismissHint} />
        </View>
      ) : (
        <Button label={MOSAIC_HINT_CLOSE} variant="ghost" compact onPress={game.dismissHint} />
      )}
    </View>
  );
}

interface SquareProps {
  cell: MosaicBoardCell;
  size: number;
  outline: Animated.Value;
  showLock: boolean;
  onPress: () => void;
  disabled: boolean;
}

function Square({ cell, size, outline, showLock, onPress, disabled }: SquareProps) {
  const side = (on: boolean) => (on ? OUTLINE_WIDTH : 0);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={cell.label}
      accessibilityState={{ disabled }}
      style={[s.cell, { width: size, height: size }]}
    >
      {/* The design: faint under an empty square, full under a tile. */}
      <View
        pointerEvents="none"
        style={[s.fill, { backgroundColor: MOSAIC_SLOT_COLOURS[cell.slot] ?? MOSAIC_SLOT_COLOURS[0], opacity: cell.tile === null ? FAINT : 1 }]}
      />
      {/* What marks a tile is its outline: a heavy ink line wherever the board edge or a
          different tile is next door. Two tiles are never told apart by colour. */}
      {cell.tile !== null && (
        <Animated.View
          pointerEvents="none"
          style={[
            s.fill,
            s.outline,
            {
              opacity: outline,
              borderTopWidth: side(cell.edges.top),
              borderRightWidth: side(cell.edges.right),
              borderBottomWidth: side(cell.edges.bottom),
              borderLeftWidth: side(cell.edges.left),
            },
          ]}
        >
          {showLock && (
            <View style={s.lock}>
              <Lock color={c.textPrimary} size={12} strokeWidth={2.5} />
            </View>
          )}
        </Animated.View>
      )}
      {/* Hint marks are separate frames with uniform borders (iOS draws dotted and dashed borders
          only when every side matches), so each has a shape as well as a colour. */}
      {cell.hintArea && <View pointerEvents="none" style={[s.mark, s.markArea]} />}
      {cell.hintTarget && <View pointerEvents="none" style={[s.mark, s.markTarget]} />}
      {cell.inTheWay && <View pointerEvents="none" style={[s.mark, s.markInTheWay]} />}
    </Pressable>
  );
}

function TrayTile({ tile, onPress }: { tile: MosaicTrayTile; onPress: () => void }) {
  const filled = new Set(tile.cells.map(([r, col]) => `${r},${col}`));
  const edge = (r: number, col: number) => (filled.has(`${r},${col}`) ? 0 : 2);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={tile.label}
      accessibilityState={{ selected: tile.selected }}
      style={[s.tile, tile.selected && s.tileSelected, tile.hinted && s.tileHinted]}
    >
      {/* Full width + centred: a shrink-wrapped narrow glyph can be clipped on iOS. */}
      <Text maxFontSizeMultiplier={1.2} style={s.tileNumber}>
        {tile.tile + 1}
      </Text>
      <View style={{ width: tile.cols * TRAY_SQUARE, height: tile.rows * TRAY_SQUARE }}>
        {tile.cells.map(([r, col]) => (
          <View
            key={`${r},${col}`}
            style={[
              s.traySquare,
              {
                left: col * TRAY_SQUARE,
                top: r * TRAY_SQUARE,
                borderTopWidth: edge(r - 1, col),
                borderRightWidth: edge(r, col + 1),
                borderBottomWidth: edge(r + 1, col),
                borderLeftWidth: edge(r, col - 1),
              },
            ]}
          >
            {/* The dot is the square that lands where you tap. */}
            {r === tile.anchor[0] && col === tile.anchor[1] && <View style={s.dot} />}
          </View>
        ))}
      </View>
      {tile.selected && (
        <View style={s.tick}>
          <Check color={c.textOnDark} size={16} strokeWidth={3} />
        </View>
      )}
      {tile.hinted && <Text style={s.tag}>Hint</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  game: { gap: spacing.md },
  board: {
    borderWidth: OUTLINE_WIDTH,
    borderColor: c.line,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: c.surface,
    alignSelf: 'center',
  },
  row: { flexDirection: 'row' },
  cell: { backgroundColor: c.background, borderWidth: StyleSheet.hairlineWidth, borderColor: c.hairline },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  outline: { borderColor: c.textPrimary },
  // A padlock on a white disc, so it reads on every design colour: clue tiles stay where they are.
  lock: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.textPrimary,
  },
  // Hints: the area gets a dotted frame, where the tile goes a dashed one, and a tile in the
  // way a thick dashed frame in the attention colour.
  mark: { position: 'absolute', top: 3, left: 3, right: 3, bottom: 3 },
  markArea: { borderWidth: 2, borderStyle: 'dotted', borderColor: c.hint, backgroundColor: c.hintWash },
  markTarget: { borderWidth: 3, borderStyle: 'dashed', borderColor: c.hint, backgroundColor: c.hintWash },
  markInTheWay: { borderWidth: 4, borderStyle: 'dashed', borderColor: c.attention, backgroundColor: c.errorBackground },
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
  hintInTheWay: { borderLeftColor: c.attention, borderWidth: 2, borderStyle: 'dashed', borderColor: c.attention, borderLeftWidth: 6 },
  hintWords: { gap: spacing.xs },
  tray: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingTop: spacing.sm },
  tile: {
    minWidth: MIN_TAP + 12,
    minHeight: MIN_TAP + 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderColor: c.border,
    borderRadius: radius.md,
    backgroundColor: c.surface,
  },
  // Picked: raised, a heavy outline and a tick. Never colour alone.
  tileSelected: {
    borderWidth: 3,
    borderColor: c.line,
    transform: [{ translateY: -4 }],
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  // Hinted: a dashed outline and the word "Hint".
  tileHinted: { borderStyle: 'dashed', borderColor: c.hint },
  tileNumber: { width: '100%', textAlign: 'center', fontSize: 18, fontWeight: '700', color: c.textPrimary },
  traySquare: {
    position: 'absolute',
    width: TRAY_SQUARE,
    height: TRAY_SQUARE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.tint,
    borderColor: c.textPrimary,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.textPrimary },
  tick: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primary,
  },
  tag: { fontSize: 18, fontWeight: '700', color: c.textPrimary },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  share: { ...typography.title, color: c.textPrimary },
});
