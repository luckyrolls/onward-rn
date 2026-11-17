import { parseSudokuGrid, sudokuGeometry } from './grid';
import { nextStep, type SudokuHintStep } from './hints';
import type { SudokuPuzzle, SudokuSize } from './types';

export type SudokuStatus = 'playing' | 'solved' | 'revealed';

export type SudokuMessage =
  | { kind: 'pick_cell' }
  | { kind: 'locked' }
  | { kind: 'cell_filled' }
  | { kind: 'placed'; cell: number; digit: number }
  | { kind: 'cleared'; cell: number }
  | { kind: 'note_added'; cell: number; digit: number }
  | { kind: 'note_removed'; cell: number; digit: number }
  | { kind: 'notes_mode'; on: boolean }
  | { kind: 'undone' }
  | { kind: 'nothing_to_undo' }
  /** Hint level 1, "Look here". */
  | { kind: 'hint_look'; step: SudokuHintStep }
  /** Hint level 2, "Here's why". */
  | { kind: 'hint_why'; step: SudokuHintStep }
  /** Hint level 3, "Show me": the digit was placed. */
  | { kind: 'hint'; cell: number; digit: number }
  | { kind: 'check_offer' }
  | { kind: 'check_shown'; cell: number }
  | { kind: 'solved' }
  | { kind: 'revealed' };

/**
 * What the hint area shows. A step goes Look here (1) → Here's why (2) → Show me (places the digit,
 * then closes). While an entry doesn't fit, a step is never shown: the check is offered instead.
 */
export type SudokuHintView =
  | { kind: 'step'; level: 1 | 2; step: SudokuHintStep }
  | { kind: 'check_offer' }
  | { kind: 'check_shown'; cell: number };

interface Snapshot {
  grid: number[];
  notes: number[];
}

export interface SudokuState extends Snapshot {
  puzzle: SudokuPuzzle;
  size: SudokuSize;
  /** Parsed givens (0 for empty) and solution. */
  givens: number[];
  solution: number[];
  /** `grid`: 0 for empty. `notes`: per cell, a bitmask of noted digits (bit d-1). */
  selected: number | null;
  notesMode: boolean;
  /** Earlier grids and notes, for undo. */
  history: Snapshot[];
  /** Digits placed by "Show me" (hint level 3). */
  hintsUsed: number;
  /** "Look here" and "Here's why" views (hint levels 1 and 2). */
  hintStepsViewed: number;
  hint: SudokuHintView | null;
  usedNotes: boolean;
  status: SudokuStatus;
  message: SudokuMessage | null;
}

export type SudokuAction =
  | { type: 'select'; cell: number }
  /** Move the selection by rows and columns, stopping at the edges. */
  | { type: 'move'; rows: number; cols: number }
  | { type: 'enter'; digit: number }
  | { type: 'clear' }
  | { type: 'toggle_notes' }
  | { type: 'undo' }
  /** One level deeper: Look here, Here's why, Show me. */
  | { type: 'hint' }
  /** "Yes" to the check: highlight the entry that doesn't fit. */
  | { type: 'show_wrong_entry' }
  /** "No" to the check, or close the hint area. */
  | { type: 'dismiss_hint' }
  /** "Finish it for me": ends the game with outcome "revealed". */
  | { type: 'reveal' };

export function createSudokuState(puzzle: SudokuPuzzle): SudokuState {
  const givens = parseSudokuGrid(puzzle.givens);
  return {
    puzzle,
    size: puzzle.size,
    givens,
    solution: parseSudokuGrid(puzzle.solution),
    grid: givens.slice(),
    notes: givens.map(() => 0),
    selected: null,
    notesMode: false,
    history: [],
    hintsUsed: 0,
    hintStepsViewed: 0,
    hint: null,
    usedNotes: false,
    status: 'playing',
    message: null,
  };
}

export function isSudokuComplete(state: SudokuState): boolean {
  return state.status !== 'playing';
}

/** The next change, remembering the current grid and notes for undo. */
function withHistory(state: SudokuState): Pick<SudokuState, 'history'> {
  return { history: [...state.history, { grid: state.grid, notes: state.notes }] };
}

function isSolved(state: Pick<SudokuState, 'grid' | 'solution'>, grid: readonly number[]): boolean {
  return grid.every((d, i) => d === state.solution[i]);
}

/**
 * The first entry that doesn't match the solution, or null. Apart from noticing that the grid is
 * complete, this is the ONLY place entries are compared with the solution, and it runs only when the
 * player asks for a hint: conflicts and everything else look at the row, column and box alone.
 */
export function sudokuFirstWrongEntry(state: Pick<SudokuState, 'grid' | 'givens' | 'solution'>): number | null {
  const i = state.grid.findIndex((d, cell) => d !== 0 && state.givens[cell] === 0 && d !== state.solution[cell]);
  return i === -1 ? null : i;
}

/** Put a digit in a cell, clearing that cell's notes and the digit from notes in its row, column and box. */
function placeDigit(state: SudokuState, cell: number, digit: number) {
  const grid = state.grid.slice();
  grid[cell] = digit;
  const notes = state.notes.slice();
  notes[cell] = 0;
  const off = ~(1 << (digit - 1));
  for (const peer of sudokuGeometry(state.size).peers[cell] as number[]) notes[peer] = (notes[peer] as number) & off;
  return { grid, notes };
}

function enter(state: SudokuState, digit: number): SudokuState {
  if (!Number.isInteger(digit) || digit < 1 || digit > state.size) return state;
  const cell = state.selected;
  if (cell === null) return { ...state, message: { kind: 'pick_cell' } };
  if (state.givens[cell] !== 0) return { ...state, message: { kind: 'locked' } };

  if (state.notesMode) {
    if (state.grid[cell] !== 0) return { ...state, message: { kind: 'cell_filled' } };
    const notes = state.notes.slice();
    const had = ((notes[cell] as number) & (1 << (digit - 1))) !== 0;
    notes[cell] = (notes[cell] as number) ^ (1 << (digit - 1));
    return {
      ...state,
      ...withHistory(state),
      notes,
      usedNotes: state.usedNotes || !had,
      message: { kind: had ? 'note_removed' : 'note_added', cell, digit },
    };
  }

  if (state.grid[cell] === digit) return state;
  const placed = placeDigit(state, cell, digit);
  const solved = isSolved(state, placed.grid);
  return {
    ...state,
    ...withHistory(state),
    ...placed,
    hint: null,
    status: solved ? 'solved' : 'playing',
    selected: solved ? null : cell,
    message: solved ? { kind: 'solved' } : { kind: 'placed', cell, digit },
  };
}

function clear(state: SudokuState): SudokuState {
  const cell = state.selected;
  if (cell === null) return { ...state, message: { kind: 'pick_cell' } };
  if (state.givens[cell] !== 0) return { ...state, message: { kind: 'locked' } };
  if (state.grid[cell] === 0 && state.notes[cell] === 0) return state;
  const grid = state.grid.slice();
  const notes = state.notes.slice();
  const hadDigit = grid[cell] !== 0;
  grid[cell] = 0;
  notes[cell] = 0;
  return { ...state, ...withHistory(state), grid, notes, hint: hadDigit ? null : state.hint, message: { kind: 'cleared', cell } };
}

/** Place a hint's digit ("Show me"). */
function showMe(state: SudokuState, cell: number, digit: number): SudokuState {
  const placed = placeDigit(state, cell, digit);
  const solved = isSolved(state, placed.grid);
  return {
    ...state,
    ...withHistory(state),
    ...placed,
    hint: null,
    hintsUsed: state.hintsUsed + 1,
    selected: solved ? null : cell,
    status: solved ? 'solved' : 'playing',
    message: solved ? { kind: 'solved' } : { kind: 'hint', cell, digit },
  };
}

function hint(state: SudokuState): SudokuState {
  const view = state.hint;
  if (view?.kind === 'step') {
    if (view.level === 1) {
      return { ...state, hint: { ...view, level: 2 }, hintStepsViewed: state.hintStepsViewed + 1, message: { kind: 'hint_why', step: view.step } };
    }
    return showMe(state, view.step.target_cells[0] as number, view.step.digit);
  }

  // A new step. The check always comes first, so a technique is never taught from a grid that
  // holds a number that doesn't fit.
  if (sudokuFirstWrongEntry(state) !== null) {
    if (view?.kind === 'check_shown') return state;
    return { ...state, hint: { kind: 'check_offer' }, message: { kind: 'check_offer' } };
  }
  const step = nextStep(state.grid);
  if (step) {
    return { ...state, hint: { kind: 'step', level: 1, step }, hintStepsViewed: state.hintStepsViewed + 1, message: { kind: 'hint_look', step } };
  }
  // The techniques always find a step in a valid puzzle with right entries; this is only a safety net.
  const cell = state.selected !== null && state.grid[state.selected] === 0 ? state.selected : state.grid.indexOf(0);
  return cell === -1 ? state : showMe(state, cell, state.solution[cell] as number);
}

function showWrongEntry(state: SudokuState): SudokuState {
  if (state.hint?.kind !== 'check_offer') return state;
  const cell = sudokuFirstWrongEntry(state);
  if (cell === null) return { ...state, hint: null, message: null };
  return { ...state, selected: cell, hint: { kind: 'check_shown', cell }, message: { kind: 'check_shown', cell } };
}

function move(state: SudokuState, rows: number, cols: number): SudokuState {
  const { size } = state;
  if (state.selected === null) return { ...state, selected: 0 };
  const r = Math.min(size - 1, Math.max(0, Math.floor(state.selected / size) + rows));
  const c = Math.min(size - 1, Math.max(0, (state.selected % size) + cols));
  return { ...state, selected: r * size + c };
}

/** Pure reducer. Every action is a no-op once the game is complete. Changing the grid closes any hint. */
export function sudokuReducer(state: SudokuState, action: SudokuAction): SudokuState {
  if (isSudokuComplete(state)) return state;
  switch (action.type) {
    case 'select':
      return action.cell >= 0 && action.cell < state.grid.length ? { ...state, selected: action.cell } : state;
    case 'move':
      return move(state, action.rows, action.cols);
    case 'enter':
      return enter(state, action.digit);
    case 'clear':
      return clear(state);
    case 'toggle_notes':
      return { ...state, notesMode: !state.notesMode, message: { kind: 'notes_mode', on: !state.notesMode } };
    case 'undo': {
      const last = state.history[state.history.length - 1];
      if (!last) return { ...state, message: { kind: 'nothing_to_undo' } };
      const gridChanged = last.grid.some((d, i) => d !== state.grid[i]);
      return {
        ...state,
        grid: last.grid,
        notes: last.notes,
        history: state.history.slice(0, -1),
        hint: gridChanged ? null : state.hint,
        message: { kind: 'undone' },
      };
    }
    case 'hint':
      return hint(state);
    case 'show_wrong_entry':
      return showWrongEntry(state);
    case 'dismiss_hint':
      return state.hint ? { ...state, hint: null, message: null } : state;
    case 'reveal':
      return {
        ...state,
        ...withHistory(state),
        grid: state.solution,
        notes: state.notes.map(() => 0),
        selected: null,
        hint: null,
        status: 'revealed',
        message: { kind: 'revealed' },
      };
  }
}
