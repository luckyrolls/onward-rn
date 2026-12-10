import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  buildMosaicCompletionEvent,
  buildMosaicShareText,
  createMosaicState,
  isMosaicComplete,
  mosaicCellLabel,
  mosaicHintExplanation,
  mosaicHintLookText,
  mosaicMessageText,
  mosaicReducer,
  mosaicTileLabel,
  mosaicTrayTiles,
  rotateMosaicShape,
  MOSAIC_HINT_BUTTON,
  MOSAIC_HINT_CELL_LABELS,
  MOSAIC_HINT_LEVEL_TITLES,
  MOSAIC_IN_THE_WAY_OFFER,
  type MosaicAction,
  type MosaicCellPair,
  type MosaicCompletionEvent,
  type MosaicMessage,
  type MosaicPuzzle,
  type MosaicRotation,
  type MosaicState,
  type MosaicStatus,
} from '../core';

export interface UseMosaicGameOptions {
  /** Called once when the game ends. The hook never sends the event anywhere itself. */
  onComplete?: (event: MosaicCompletionEvent) => void;
  /** Clock used for completed_local_date. Injectable for tests. */
  now?: () => Date;
}

/** Which sides of a square are a tile's outline: the board edge or a different tile next door. */
export interface MosaicEdges {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export interface MosaicBoardCell {
  cell: number;
  row: number;
  col: number;
  /** The design's palette slot here (0..paletteSize-1). Renderers map slots to their own colours. */
  slot: number;
  /** The tile covering this square (its index), or null when empty. */
  tile: number | null;
  /** Covered by a clue tile, which can't be lifted. */
  locked: boolean;
  /** Outline sides, for a covered square. All false when empty. */
  edges: MosaicEdges;
  /** The keyboard cursor is here. */
  cursor: boolean;
  /** "Look here": the area the hint is about. */
  hintArea: boolean;
  /** "Here's why": where the hinted tile goes. */
  hintTarget: boolean;
  /** The player asked which tile is in the way, and it covers this square. */
  inTheWay: boolean;
  /** Accessible name, e.g. "Row 2 column 4, tile 3", plus any hint highlight. */
  label: string;
}

export interface MosaicTrayTile {
  /** Index in puzzle.pieces; the player-facing number is tile + 1. */
  tile: number;
  /** The tile's squares in its current turn, normalised (top row 0, left column 0). */
  cells: MosaicCellPair[];
  /** Bounding box of `cells`. */
  rows: number;
  cols: number;
  /** The anchor square (where the dot is drawn): always on the top row. */
  anchor: MosaicCellPair;
  rotation: MosaicRotation;
  selected: boolean;
  /** "Here's why" is about this tile. */
  hinted: boolean;
  /** Accessible name, e.g. "Tile 3, L-shape, four squares, rotated 90". */
  label: string;
}

/** What the hint area shows. Renderers show `title` and `text`; screen readers get `spoken`. */
export interface MosaicHintPanel {
  kind: 'look' | 'why' | 'in_the_way_offer' | 'in_the_way_shown';
  /** "Look here" or "Here's why"; null for the in-the-way offer. */
  title: string | null;
  /** Visible text. Empty at "Look here", where only the highlight shows. */
  text: string;
  /** Everything a screen reader should hear, for an aria-live / accessibilityLiveRegion region. */
  spoken: string;
}

export interface MosaicGame {
  puzzle: MosaicPuzzle;
  rows: number;
  cols: number;
  paletteSize: number;
  status: MosaicStatus;
  isComplete: boolean;
  /** Row by row. */
  cells: MosaicBoardCell[];
  /** Tiles waiting in the tray, in puzzle order. */
  tray: MosaicTrayTile[];
  selected: number | null;
  cursor: number | null;
  canUndo: boolean;
  /** Tiles placed by "Show me". */
  hintsUsed: number;
  /** "Look here" and "Here's why" views. */
  hintStepsViewed: number;
  /** null when no hint is showing. */
  hintPanel: MosaicHintPanel | null;
  /** What the next Hint tap does: "Hint", "Hint: Here's why" or "Hint: Show me". */
  hintButtonLabel: string;
  message: MosaicMessage | null;
  /** Player-facing text for `message`, suitable for an aria-live region. */
  messageText: string | null;
  completionEvent: MosaicCompletionEvent | null;
  /** Share text; null until the game ends. */
  shareText: string | null;
  /** Pick a tray tile, or put it down if already picked. */
  selectTile: (tile: number) => void;
  /** Turn the picked tile a quarter turn clockwise. */
  rotate: () => void;
  /** Tap a board square: lift the tile on it, or place the picked tile's dot there. */
  tapCell: (cell: number) => void;
  undo: () => void;
  /** One level deeper: Look here, Here's why, Show me. */
  hint: () => void;
  /** "Yes" to "want to see which?": highlights the tile in the way. */
  showInTheWay: () => void;
  /** "No" to the offer, or close the hint area. */
  dismissHint: () => void;
  /** "Finish it for me": completes the mosaic (outcome "revealed"). */
  reveal: () => void;
  /**
   * Handle a key name: arrows move the board cursor, r/R turns the picked tile. Enter and Space
   * are left to the focused button. Returns true if the key was used.
   */
  pressKey: (key: string) => boolean;
}

type HookAction = MosaicAction | { type: 'reset'; puzzle: MosaicPuzzle };

function hookReducer(state: MosaicState, action: HookAction): MosaicState {
  return action.type === 'reset' ? createMosaicState(action.puzzle) : mosaicReducer(state, action);
}

const ARROWS: Record<string, { rows: number; cols: number }> = {
  ArrowUp: { rows: -1, cols: 0 },
  ArrowDown: { rows: 1, cols: 0 },
  ArrowLeft: { rows: 0, cols: -1 },
  ArrowRight: { rows: 0, cols: 1 },
};

const NO_EDGES: MosaicEdges = { top: false, right: false, bottom: false, left: false };

const systemNow = () => new Date();

export function useMosaicGame(puzzle: MosaicPuzzle, options: UseMosaicGameOptions = {}): MosaicGame {
  const { onComplete, now = systemNow } = options;
  const [state, dispatch] = useReducer(hookReducer, puzzle, createMosaicState);

  // A different puzzle starts a fresh game.
  if (state.puzzle.puzzle_id !== puzzle.puzzle_id) dispatch({ type: 'reset', puzzle });

  const latest = useRef({ onComplete, now });
  useEffect(() => {
    latest.current = { onComplete, now };
  });

  // Once complete, the reducer returns the same state object for every action.
  const completionEvent = useMemo(() => (isMosaicComplete(state) ? buildMosaicCompletionEvent(state, latest.current.now()) : null), [state]);
  const reported = useRef<MosaicCompletionEvent | null>(null);
  useEffect(() => {
    if (completionEvent && reported.current !== completionEvent) {
      reported.current = completionEvent;
      latest.current.onComplete?.(completionEvent);
    }
  }, [completionEvent]);

  const selectTile = useCallback((tile: number) => dispatch({ type: 'select', tile }), []);
  const rotate = useCallback(() => dispatch({ type: 'rotate' }), []);
  const tapCell = useCallback((cell: number) => dispatch({ type: 'tap', cell }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const hint = useCallback(() => dispatch({ type: 'hint' }), []);
  const showInTheWay = useCallback(() => dispatch({ type: 'show_in_the_way' }), []);
  const dismissHint = useCallback(() => dispatch({ type: 'dismiss_hint' }), []);
  const reveal = useCallback(() => dispatch({ type: 'reveal' }), []);
  const pressKey = useCallback((key: string) => {
    const arrow = ARROWS[key];
    if (arrow) {
      dispatch({ type: 'move', ...arrow });
      return true;
    }
    if (key === 'r' || key === 'R') {
      dispatch({ type: 'rotate' });
      return true;
    }
    return false;
  }, []);

  const { rows, cols } = state;
  const view = state.hint;
  const step = view?.kind === 'step' ? view : null;

  const cells = useMemo<MosaicBoardCell[]>(() => {
    const area = new Set(step?.level === 1 ? step.step.area_cells : []);
    const target = new Set(step?.level === 2 ? step.step.target_cells : []);
    const inTheWayTile = view?.kind === 'in_the_way_shown' ? view.tile : null;
    const same = (cell: number, r: number, c: number) => r >= 0 && r < rows && c >= 0 && c < cols && state.cover[r * cols + c] === state.cover[cell];
    return state.cover.map((covering, cell) => {
      const row = Math.floor(cell / cols);
      const col = cell % cols;
      const tile = covering === -1 ? null : covering;
      const inTheWay = tile !== null && tile === inTheWayTile;
      let suffix = '';
      if (inTheWay) suffix = `, ${MOSAIC_HINT_CELL_LABELS.in_the_way}`;
      else if (target.has(cell)) suffix = `, ${MOSAIC_HINT_CELL_LABELS.target}`;
      else if (area.has(cell)) suffix = `, ${MOSAIC_HINT_CELL_LABELS.area}`;
      return {
        cell,
        row,
        col,
        slot: Number(state.puzzle.design.cells[cell] ?? 0),
        tile,
        locked: tile !== null && state.locked[tile] === true,
        edges:
          tile === null
            ? NO_EDGES
            : { top: !same(cell, row - 1, col), right: !same(cell, row, col + 1), bottom: !same(cell, row + 1, col), left: !same(cell, row, col - 1) },
        cursor: state.cursor === cell,
        hintArea: area.has(cell),
        hintTarget: target.has(cell),
        inTheWay,
        label: mosaicCellLabel(state, cell) + suffix,
      };
    });
  }, [state, step, view, rows, cols]);

  const tray = useMemo<MosaicTrayTile[]>(
    () =>
      mosaicTrayTiles(state).map((tile) => {
        const rotation = state.turns[tile] as MosaicRotation;
        const turned = rotateMosaicShape(state.shapes[tile] as MosaicCellPair[], rotation);
        const hinted = step?.level === 2 && step.step.tile === tile;
        return {
          tile,
          cells: turned,
          rows: Math.max(...turned.map(([r]) => r)) + 1,
          cols: Math.max(...turned.map(([, c]) => c)) + 1,
          anchor: turned[0] as MosaicCellPair,
          rotation,
          selected: state.selected === tile,
          hinted,
          label: mosaicTileLabel(state, tile) + (hinted ? ', hint: this tile' : ''),
        };
      }),
    [state, step],
  );

  const hintPanel = useMemo<MosaicHintPanel | null>(() => {
    if (!view) return null;
    if (view.kind === 'in_the_way_offer') return { kind: 'in_the_way_offer', title: null, text: MOSAIC_IN_THE_WAY_OFFER, spoken: MOSAIC_IN_THE_WAY_OFFER };
    if (view.kind === 'in_the_way_shown') {
      const text = mosaicMessageText({ kind: 'in_the_way_shown', tile: view.tile }, state);
      return { kind: 'in_the_way_shown', title: null, text, spoken: text };
    }
    if (view.level === 1) return { kind: 'look', title: MOSAIC_HINT_LEVEL_TITLES[1], text: '', spoken: mosaicHintLookText(view.step, cols) };
    const text = mosaicHintExplanation(view.step, state);
    return { kind: 'why', title: MOSAIC_HINT_LEVEL_TITLES[2], text, spoken: `${MOSAIC_HINT_LEVEL_TITLES[2]}. ${text}` };
  }, [view, state, cols]);

  const hintButtonLabel = step === null ? MOSAIC_HINT_BUTTON.start : step.level === 1 ? MOSAIC_HINT_BUTTON.why : MOSAIC_HINT_BUTTON.show;
  const complete = isMosaicComplete(state);
  return {
    puzzle: state.puzzle,
    rows,
    cols,
    paletteSize: state.puzzle.design.palette_size,
    status: state.status,
    isComplete: complete,
    cells,
    tray,
    selected: state.selected,
    cursor: state.cursor,
    canUndo: !complete && state.history.length > 0,
    hintsUsed: state.hintsUsed,
    hintStepsViewed: state.hintStepsViewed,
    hintPanel,
    hintButtonLabel,
    message: state.message,
    // While the hint area is up, it does the announcing.
    messageText: state.message && !hintPanel ? mosaicMessageText(state.message, state) : null,
    completionEvent,
    shareText: state.status === 'playing' ? null : buildMosaicShareText(state.puzzle, state.status),
    selectTile,
    rotate,
    tapCell,
    undo,
    hint,
    showInTheWay,
    dismissHint,
    reveal,
    pressKey,
  };
}
