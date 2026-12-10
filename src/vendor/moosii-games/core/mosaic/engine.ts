import { nextMosaicHint, mosaicTileInTheWay, type MosaicHintBoard, type MosaicHintStep } from './hints';
import { nextMosaicRotation, mosaicPlacedCells } from './shape';
import type { MosaicCellPair, MosaicPuzzle, MosaicRotation } from './types';

export type MosaicStatus = 'playing' | 'solved' | 'revealed';

/** Where a tile sits on the board: its anchor's square and its turn. */
export interface MosaicTilePosition {
  row: number;
  col: number;
  rotation: MosaicRotation;
}

export type MosaicMessage =
  | { kind: 'pick_tile' }
  | { kind: 'off_board' }
  | { kind: 'overlap' }
  | { kind: 'locked' }
  | { kind: 'selected'; tile: number }
  | { kind: 'deselected'; tile: number }
  | { kind: 'turned'; tile: number }
  | { kind: 'placed'; tile: number }
  | { kind: 'lifted'; tile: number }
  | { kind: 'undone' }
  | { kind: 'nothing_to_undo' }
  /** Hint level 1, "Look here". */
  | { kind: 'hint_look'; step: MosaicHintStep }
  /** Hint level 2, "Here's why". */
  | { kind: 'hint_why'; step: MosaicHintStep }
  /** Hint level 3, "Show me": the tile was placed. */
  | { kind: 'hint'; tile: number }
  | { kind: 'in_the_way_offer' }
  | { kind: 'in_the_way_shown'; tile: number }
  | { kind: 'solved' }
  | { kind: 'revealed' };

/**
 * What the hint area shows. A step goes Look here (1) → Here's why (2) → Show me (places the
 * tile, then closes). While the board can't be finished, no step is shown: the offer to point out
 * the tile in the way comes instead.
 */
export type MosaicHintView =
  | { kind: 'step'; level: 1 | 2; step: MosaicHintStep }
  | { kind: 'in_the_way_offer' }
  | { kind: 'in_the_way_shown'; tile: number };

interface Snapshot {
  /** Per tile: where it sits, or null while it is in the tray. Clue tiles are always placed. */
  placed: (MosaicTilePosition | null)[];
  /** Per tile: its current turn (kept when placed, so a lifted tile comes back the same way round). */
  turns: MosaicRotation[];
  /** The player's tiles on the board, oldest first: how the tile "in the way" is chosen. */
  order: number[];
}

export interface MosaicState extends Snapshot {
  puzzle: MosaicPuzzle;
  rows: number;
  cols: number;
  /** Each tile's authored shape, by index in puzzle.pieces. */
  shapes: MosaicCellPair[][];
  /** Clue tiles: placed from the start and never lifted. */
  locked: boolean[];
  /** Per board square: the tile index covering it, or -1. Derived from `placed`. */
  cover: number[];
  /** The tile picked from the tray, if any. */
  selected: number | null;
  /** The keyboard cursor on the board, if any. */
  cursor: number | null;
  history: Snapshot[];
  /** Tiles placed by "Show me" (hint level 3). */
  hintsUsed: number;
  /** "Look here" and "Here's why" views (hint levels 1 and 2). */
  hintStepsViewed: number;
  hint: MosaicHintView | null;
  status: MosaicStatus;
  message: MosaicMessage | null;
}

export type MosaicAction =
  /** Pick a tile in the tray, or put it back down if it is already picked. */
  | { type: 'select'; tile: number }
  /** Turn the picked tile a quarter turn clockwise. */
  | { type: 'rotate' }
  /**
   * Tap a board square: lifts a player's tile that covers it, otherwise places the picked tile
   * with its anchor (the dot) on that square.
   */
  | { type: 'tap'; cell: number }
  /** Move the keyboard cursor by rows and columns, stopping at the edges. */
  | { type: 'move'; rows: number; cols: number }
  | { type: 'undo' }
  /** One level deeper: Look here, Here's why, Show me. */
  | { type: 'hint' }
  /** "Yes" to the offer: highlight the tile that is in the way. */
  | { type: 'show_in_the_way' }
  /** "No" to the offer, or close the hint area. */
  | { type: 'dismiss_hint' }
  /** "Finish it for me": ends the game with outcome "revealed". */
  | { type: 'reveal' };

function coverOf(state: Pick<MosaicState, 'rows' | 'cols' | 'shapes'>, placed: readonly (MosaicTilePosition | null)[]): number[] {
  const cover: number[] = Array.from({ length: state.rows * state.cols }, () => -1);
  placed.forEach((pos, tile) => {
    if (!pos) return;
    for (const [r, c] of mosaicPlacedCells(state.shapes[tile] as MosaicCellPair[], pos)) cover[r * state.cols + c] = tile;
  });
  return cover;
}

export function createMosaicState(puzzle: MosaicPuzzle): MosaicState {
  const shapes = puzzle.pieces.map((p) => p.cells.map(([r, c]) => [r, c] as MosaicCellPair));
  const clueFor = (id: string) => puzzle.clues.find((c) => c.piece_id === id);
  const placed = puzzle.pieces.map((p) => {
    const clue = clueFor(p.id);
    return clue ? { row: clue.row, col: clue.col, rotation: clue.rotation } : null;
  });
  const base = { rows: puzzle.rows, cols: puzzle.cols, shapes };
  return {
    puzzle,
    ...base,
    locked: puzzle.pieces.map((p) => clueFor(p.id) !== undefined),
    placed,
    turns: placed.map((pos) => pos?.rotation ?? 0),
    order: [],
    cover: coverOf(base, placed),
    selected: null,
    cursor: null,
    history: [],
    hintsUsed: 0,
    hintStepsViewed: 0,
    hint: null,
    status: 'playing',
    message: null,
  };
}

export function isMosaicComplete(state: MosaicState): boolean {
  return state.status !== 'playing';
}

/** Tile indexes still in the tray, in puzzle order. */
export function mosaicTrayTiles(state: Pick<MosaicState, 'placed'>): number[] {
  return state.placed.flatMap((pos, tile) => (pos ? [] : [tile]));
}

/** The board as the hint logic sees it. */
export function mosaicHintBoard(state: MosaicState): MosaicHintBoard {
  return { rows: state.rows, cols: state.cols, cover: state.cover, shapes: state.shapes, remaining: mosaicTrayTiles(state) };
}

function snapshot(state: MosaicState): Snapshot {
  return { placed: state.placed, turns: state.turns, order: state.order };
}

/** Put a tile on the board. Solved as soon as every square is covered, by any tiling. */
function putDown(state: MosaicState, tile: number, pos: MosaicTilePosition, message: MosaicMessage): MosaicState {
  const placed = state.placed.slice();
  placed[tile] = pos;
  const turns = state.turns.slice();
  turns[tile] = pos.rotation;
  const cover = coverOf(state, placed);
  const solved = cover.every((t) => t !== -1);
  return {
    ...state,
    history: [...state.history, snapshot(state)],
    placed,
    turns,
    order: [...state.order.filter((t) => t !== tile), tile],
    cover,
    selected: null,
    hint: null,
    status: solved ? 'solved' : 'playing',
    message: solved ? { kind: 'solved' } : message,
  };
}

function lift(state: MosaicState, tile: number): MosaicState {
  const placed = state.placed.slice();
  placed[tile] = null;
  return {
    ...state,
    history: [...state.history, snapshot(state)],
    placed,
    order: state.order.filter((t) => t !== tile),
    cover: coverOf(state, placed),
    selected: tile,
    hint: null,
    message: { kind: 'lifted', tile },
  };
}

function tap(state: MosaicState, cell: number): MosaicState {
  if (!Number.isInteger(cell) || cell < 0 || cell >= state.cover.length) return state;
  const moved = { ...state, cursor: cell };
  const under = state.cover[cell] as number;
  if (under !== -1) return state.locked[under] ? { ...moved, message: { kind: 'locked' } } : lift(moved, under);
  const tile = state.selected;
  if (tile === null) return { ...moved, message: { kind: 'pick_tile' } };
  const pos = { row: Math.floor(cell / state.cols), col: cell % state.cols, rotation: state.turns[tile] as MosaicRotation };
  const cells = mosaicPlacedCells(state.shapes[tile] as MosaicCellPair[], pos);
  if (cells.some(([r, c]) => r < 0 || r >= state.rows || c < 0 || c >= state.cols)) return { ...moved, message: { kind: 'off_board' } };
  if (cells.some(([r, c]) => state.cover[r * state.cols + c] !== -1)) return { ...moved, message: { kind: 'overlap' } };
  return putDown(moved, tile, pos, { kind: 'placed', tile });
}

function hint(state: MosaicState): MosaicState {
  const view = state.hint;
  if (view?.kind === 'step') {
    if (view.level === 1) {
      return { ...state, hint: { ...view, level: 2 }, hintStepsViewed: state.hintStepsViewed + 1, message: { kind: 'hint_why', step: view.step } };
    }
    const { step } = view;
    const next = putDown(state, step.tile, { row: step.row, col: step.col, rotation: step.rotation }, { kind: 'hint', tile: step.tile });
    return { ...next, hintsUsed: state.hintsUsed + 1 };
  }
  if (view?.kind === 'in_the_way_shown') return state;

  const found = nextMosaicHint(mosaicHintBoard(state));
  if (found.kind === 'full') return state;
  if (found.kind === 'in_the_way') return { ...state, hint: { kind: 'in_the_way_offer' }, message: { kind: 'in_the_way_offer' } };
  return {
    ...state,
    hint: { kind: 'step', level: 1, step: found.step },
    hintStepsViewed: state.hintStepsViewed + 1,
    message: { kind: 'hint_look', step: found.step },
  };
}

function showInTheWay(state: MosaicState): MosaicState {
  if (state.hint?.kind !== 'in_the_way_offer') return state;
  const tile = mosaicTileInTheWay(mosaicHintBoard(state), state.order);
  if (tile === null) return { ...state, hint: null, message: null };
  return { ...state, hint: { kind: 'in_the_way_shown', tile }, message: { kind: 'in_the_way_shown', tile } };
}

/** Before the first move the cursor is on the first square (where keyboard focus lands), so the first arrow moves from there. */
function move(state: MosaicState, rows: number, cols: number): MosaicState {
  const from = state.cursor ?? 0;
  const r = Math.min(state.rows - 1, Math.max(0, Math.floor(from / state.cols) + rows));
  const c = Math.min(state.cols - 1, Math.max(0, (from % state.cols) + cols));
  return { ...state, cursor: r * state.cols + c };
}

/** Pure reducer. Every action is a no-op once the game is complete. Changing the board closes any hint. */
export function mosaicReducer(state: MosaicState, action: MosaicAction): MosaicState {
  if (isMosaicComplete(state)) return state;
  switch (action.type) {
    case 'select': {
      const { tile } = action;
      if (!Number.isInteger(tile) || tile < 0 || tile >= state.placed.length || state.placed[tile]) return state;
      if (state.selected === tile) return { ...state, selected: null, message: { kind: 'deselected', tile } };
      return { ...state, selected: tile, message: { kind: 'selected', tile } };
    }
    case 'rotate': {
      const tile = state.selected;
      if (tile === null) return { ...state, message: { kind: 'pick_tile' } };
      const turns = state.turns.slice();
      turns[tile] = nextMosaicRotation(turns[tile] as MosaicRotation);
      return { ...state, turns, message: { kind: 'turned', tile } };
    }
    case 'tap':
      return tap(state, action.cell);
    case 'move':
      return move(state, action.rows, action.cols);
    case 'undo': {
      const last = state.history[state.history.length - 1];
      if (!last) return { ...state, message: { kind: 'nothing_to_undo' } };
      return {
        ...state,
        ...last,
        cover: coverOf(state, last.placed),
        history: state.history.slice(0, -1),
        selected: null,
        hint: null,
        message: { kind: 'undone' },
      };
    }
    case 'hint':
      return hint(state);
    case 'show_in_the_way':
      return showInTheWay(state);
    case 'dismiss_hint':
      return state.hint ? { ...state, hint: null, message: null } : state;
    case 'reveal': {
      const placed = state.puzzle.pieces.map((p) => {
        const s = state.puzzle.solution.find((x) => x.piece_id === p.id);
        return s ? { row: s.row, col: s.col, rotation: s.rotation } : null;
      });
      return {
        ...state,
        history: [...state.history, snapshot(state)],
        placed,
        turns: placed.map((pos) => pos?.rotation ?? 0),
        cover: coverOf(state, placed),
        selected: null,
        hint: null,
        status: 'revealed',
        message: { kind: 'revealed' },
      };
    }
  }
}
