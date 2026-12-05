import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  buildSudokuCompletionEvent,
  buildSudokuShareText,
  createSudokuState,
  isSudokuComplete,
  sudokuCellLabel,
  sudokuConflicts,
  sudokuGeometry,
  sudokuMessageText,
  sudokuNoteDigits,
  sudokuReducer,
  sudokuHintExplanation,
  sudokuHintLookText,
  sudokuHintName,
  sudokuUnitCells,
  SUDOKU_CHECK_OFFER,
  SUDOKU_HINT_BUTTON,
  SUDOKU_HINT_CELL_LABELS,
  SUDOKU_HINT_LEVEL_TITLES,
  type SudokuAction,
  type SudokuCompletionEvent,
  type SudokuMessage,
  type SudokuPuzzle,
  type SudokuSize,
  type SudokuState,
  type SudokuStatus,
} from '../core';

export interface UseSudokuGameOptions {
  /** Whether conflicts start switched on. Defaults to true. */
  showConflicts?: boolean;
  /** Called once when the game ends. The hook never sends the event anywhere itself. */
  onComplete?: (event: SudokuCompletionEvent) => void;
  /** Clock used for completed_local_date. Injectable for tests. */
  now?: () => Date;
}

export interface SudokuCell {
  cell: number;
  row: number;
  col: number;
  /** 0 when empty. */
  digit: number;
  given: boolean;
  /** Noted digits, in order. */
  notes: number[];
  selected: boolean;
  /** Shares a row, column or box with the selected cell. */
  related: boolean;
  /** Holds the same digit as the selected cell. */
  sameDigit: boolean;
  /** Repeats a digit in its row, column or box (and conflicts are switched on). */
  conflict: boolean;
  /** In the unit a hint highlights ("Look here" and "Here's why"). */
  hintArea: boolean;
  /** "Here's why": the square the hint is about. */
  hintTarget: boolean;
  /** "Here's why": a square that explains it. */
  hintReason: boolean;
  /** The player asked to see the entry that doesn't fit, and this is it. */
  doesntFit: boolean;
  /** Accessible name, e.g. "Row 3 column 5, given 7", plus any hint highlight. */
  label: string;
}

/** What the hint area shows. Renderers show `title`, `name` and `text`; screen readers get `spoken`. */
export interface SudokuHintPanel {
  kind: 'look' | 'why' | 'check_offer' | 'check_shown';
  /** "Look here" or "Here's why"; null for the check. */
  title: string | null;
  /** The technique's name at "Here's why", e.g. "Only spot". */
  name: string | null;
  /** Visible text. Empty at "Look here", where only the highlight shows. */
  text: string;
  /** Everything a screen reader should hear, for an aria-live / accessibilityLiveRegion region. */
  spoken: string;
}

export interface SudokuGame {
  puzzle: SudokuPuzzle;
  size: SudokuSize;
  boxRows: number;
  boxCols: number;
  status: SudokuStatus;
  isComplete: boolean;
  /** Row by row. */
  cells: SudokuCell[];
  selected: number | null;
  notesMode: boolean;
  canUndo: boolean;
  /** Digits placed by "Show me". */
  hintsUsed: number;
  /** "Look here" and "Here's why" views. */
  hintStepsViewed: number;
  /** null when no hint is showing. */
  hintPanel: SudokuHintPanel | null;
  /** What the next Hint tap does: "Hint", "Hint: Here's why" or "Hint: Show me". */
  hintButtonLabel: string;
  usedNotes: boolean;
  showConflicts: boolean;
  setShowConflicts: (on: boolean) => void;
  message: SudokuMessage | null;
  /** Player-facing text for `message`, suitable for an aria-live region. */
  messageText: string | null;
  completionEvent: SudokuCompletionEvent | null;
  /** Share text; null until the game ends. */
  shareText: string | null;
  select: (cell: number) => void;
  enter: (digit: number) => void;
  clear: () => void;
  toggleNotes: () => void;
  undo: () => void;
  /** One level deeper: Look here, Here's why, Show me. */
  hint: () => void;
  /** "Yes" to "want to see which?": highlights the entry that doesn't fit. */
  showWrongEntry: () => void;
  /** "No" to the check, or close the hint area. */
  dismissHint: () => void;
  /** "Finish it for me": completes the grid (outcome "revealed"). */
  reveal: () => void;
  /**
   * Handle a key name: arrows move, digits enter, Backspace/Delete clears, n/N toggles notes.
   * Returns true if the key was used, so renderers can swallow the platform event.
   */
  pressKey: (key: string) => boolean;
}

type HookAction = SudokuAction | { type: 'reset'; puzzle: SudokuPuzzle };

function hookReducer(state: SudokuState, action: HookAction): SudokuState {
  return action.type === 'reset' ? createSudokuState(action.puzzle) : sudokuReducer(state, action);
}

const ARROWS: Record<string, { rows: number; cols: number }> = {
  ArrowUp: { rows: -1, cols: 0 },
  ArrowDown: { rows: 1, cols: 0 },
  ArrowLeft: { rows: 0, cols: -1 },
  ArrowRight: { rows: 0, cols: 1 },
};

const systemNow = () => new Date();

export function useSudokuGame(puzzle: SudokuPuzzle, options: UseSudokuGameOptions = {}): SudokuGame {
  const { showConflicts: initialShow = true, onComplete, now = systemNow } = options;
  const [state, dispatch] = useReducer(hookReducer, puzzle, createSudokuState);
  const [showConflicts, setShowConflicts] = useState(initialShow);

  // A different puzzle starts a fresh game.
  if (state.puzzle.puzzle_id !== puzzle.puzzle_id) dispatch({ type: 'reset', puzzle });

  const latest = useRef({ onComplete, now });
  useEffect(() => {
    latest.current = { onComplete, now };
  });

  // Once complete, the reducer returns the same state object for every action.
  const completionEvent = useMemo(
    () => (isSudokuComplete(state) ? buildSudokuCompletionEvent(state, latest.current.now()) : null),
    [state],
  );
  const reported = useRef<SudokuCompletionEvent | null>(null);
  useEffect(() => {
    if (completionEvent && reported.current !== completionEvent) {
      reported.current = completionEvent;
      latest.current.onComplete?.(completionEvent);
    }
  }, [completionEvent]);

  const select = useCallback((cell: number) => dispatch({ type: 'select', cell }), []);
  const enter = useCallback((digit: number) => dispatch({ type: 'enter', digit }), []);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);
  const toggleNotes = useCallback(() => dispatch({ type: 'toggle_notes' }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const hint = useCallback(() => dispatch({ type: 'hint' }), []);
  const showWrongEntry = useCallback(() => dispatch({ type: 'show_wrong_entry' }), []);
  const dismissHint = useCallback(() => dispatch({ type: 'dismiss_hint' }), []);
  const reveal = useCallback(() => dispatch({ type: 'reveal' }), []);
  const { size } = state;
  const pressKey = useCallback(
    (key: string) => {
      const arrow = ARROWS[key];
      if (arrow) {
        dispatch({ type: 'move', ...arrow });
        return true;
      }
      if (key === 'Backspace' || key === 'Delete') {
        dispatch({ type: 'clear' });
        return true;
      }
      if (key === 'n' || key === 'N') {
        dispatch({ type: 'toggle_notes' });
        return true;
      }
      if (/^[1-9]$/.test(key) && Number(key) <= size) {
        dispatch({ type: 'enter', digit: Number(key) });
        return true;
      }
      return false;
    },
    [size],
  );

  const cells = useMemo<SudokuCell[]>(() => {
    const conflicts = showConflicts ? sudokuConflicts(state.grid, size) : new Set<number>();
    const { peers } = sudokuGeometry(size);
    const related = new Set(state.selected === null ? [] : peers[state.selected]);
    const selectedDigit = state.selected === null ? 0 : (state.grid[state.selected] as number);
    const view = state.hint;
    const step = view?.kind === 'step' ? view : null;
    const area = new Set(step ? sudokuUnitCells(step.step.unit, size) : []);
    const target = new Set(step?.level === 2 ? step.step.target_cells : []);
    const reason = new Set(step?.level === 2 ? step.step.reason_cells : []);
    const doesntFit = view?.kind === 'check_shown' ? view.cell : -1;
    const suffix = (cell: number) => {
      if (cell === doesntFit) return `, ${SUDOKU_HINT_CELL_LABELS.doesnt_fit}`;
      if (target.has(cell)) return `, ${SUDOKU_HINT_CELL_LABELS.target}`;
      if (reason.has(cell)) return `, ${SUDOKU_HINT_CELL_LABELS.reason}`;
      return area.has(cell) ? `, ${SUDOKU_HINT_CELL_LABELS.area}` : '';
    };
    return state.grid.map((digit, cell) => ({
      cell,
      row: Math.floor(cell / size),
      col: cell % size,
      digit,
      given: state.givens[cell] !== 0,
      notes: sudokuNoteDigits(state.notes[cell] as number, size),
      selected: state.selected === cell,
      related: related.has(cell),
      sameDigit: selectedDigit !== 0 && digit === selectedDigit && state.selected !== cell,
      conflict: conflicts.has(cell),
      hintArea: area.has(cell),
      hintTarget: target.has(cell),
      hintReason: reason.has(cell),
      doesntFit: cell === doesntFit,
      label: sudokuCellLabel(state, cell, { showConflicts }) + suffix(cell),
    }));
  }, [state, size, showConflicts]);

  const hintPanel = useMemo<SudokuHintPanel | null>(() => {
    const view = state.hint;
    if (!view) return null;
    if (view.kind === 'check_offer') return { kind: 'check_offer', title: null, name: null, text: SUDOKU_CHECK_OFFER, spoken: SUDOKU_CHECK_OFFER };
    if (view.kind === 'check_shown') {
      const text = sudokuMessageText({ kind: 'check_shown', cell: view.cell }, state);
      return { kind: 'check_shown', title: null, name: null, text, spoken: text };
    }
    if (view.level === 1) {
      return { kind: 'look', title: SUDOKU_HINT_LEVEL_TITLES[1], name: null, text: '', spoken: sudokuHintLookText(view.step) };
    }
    const name = sudokuHintName(view.step);
    const text = sudokuHintExplanation(view.step, size);
    return { kind: 'why', title: SUDOKU_HINT_LEVEL_TITLES[2], name, text, spoken: `${SUDOKU_HINT_LEVEL_TITLES[2]}. ${name}. ${text}` };
  }, [state, size]);

  const hintButtonLabel =
    state.hint?.kind !== 'step' ? SUDOKU_HINT_BUTTON.start : state.hint.level === 1 ? SUDOKU_HINT_BUTTON.why : SUDOKU_HINT_BUTTON.show;

  const complete = isSudokuComplete(state);
  const { boxRows, boxCols } = sudokuGeometry(size);
  return {
    puzzle: state.puzzle,
    size,
    boxRows,
    boxCols,
    status: state.status,
    isComplete: complete,
    cells,
    selected: state.selected,
    notesMode: state.notesMode,
    canUndo: !complete && state.history.length > 0,
    hintsUsed: state.hintsUsed,
    hintStepsViewed: state.hintStepsViewed,
    hintPanel,
    hintButtonLabel,
    usedNotes: state.usedNotes,
    showConflicts,
    setShowConflicts,
    message: state.message,
    // While the hint area is up, it does the announcing.
    messageText: state.message && !hintPanel ? sudokuMessageText(state.message, state, { showConflicts }) : null,
    completionEvent,
    shareText: state.status === 'playing' ? null : buildSudokuShareText(state.puzzle, state.status),
    select,
    enter,
    clear,
    toggleNotes,
    undo,
    hint,
    showWrongEntry,
    dismissHint,
    reveal,
    pressKey,
  };
}
