import { sudokuGeometry } from './grid';
import {
  applyClaiming,
  applyNakedPair,
  applyPointing,
  createSolverState,
  findHiddenSingle,
  findNakedSingle,
  type SolverState,
  type SolverStep,
} from './solver';
import type { SudokuSize } from './types';

/**
 * Teaching hints: the next logical step from the player's current grid, using exactly the
 * techniques the grader uses. Pure; never looks at the solution.
 */

/** Player-facing names live in hintText.ts: Only number, Only spot, Pair, Lined up. */
export type SudokuHintTechnique = 'only_number' | 'only_spot' | 'pair' | 'lined_up';

/** A row, column or box. `index` is 0-based; boxes count left to right, top to bottom. */
export interface SudokuUnitRef {
  type: 'row' | 'col' | 'box';
  index: number;
}

export interface SudokuHintStep {
  technique: SudokuHintTechnique;
  /** The digit "Show me" places. */
  digit: number;
  /** Where it goes (one cell). */
  target_cells: number[];
  /** The cells that explain it: blocking digits for singles, the pair, or the lined-up spots. */
  reason_cells: number[];
  /** What "Look here" highlights. */
  unit: SudokuUnitRef;
  /** Pair: the two digits the pair holds. */
  pair_digits?: [number, number];
  /** Lined up: the digit, the box and the row or column, and which of them confines it. */
  lined_up?: { digit: number; box: SudokuUnitRef; line: SudokuUnitRef; confined_by: 'box' | 'line' };
  /** Pair and Lined up clear the way for a single; this says which kind places the digit. */
  then?: { technique: 'only_number' | 'only_spot'; unit: SudokuUnitRef };
}

/** Converts an index into `sudokuGeometry().units` (rows, then columns, then boxes). */
export function sudokuUnitRef(unitIndex: number, size: SudokuSize): SudokuUnitRef {
  if (unitIndex < size) return { type: 'row', index: unitIndex };
  if (unitIndex < 2 * size) return { type: 'col', index: unitIndex - size };
  return { type: 'box', index: unitIndex - 2 * size };
}

export function sudokuUnitCells(unit: SudokuUnitRef, size: SudokuSize): number[] {
  const g = sudokuGeometry(size);
  const list = unit.type === 'row' ? g.rows : unit.type === 'col' ? g.cols : g.boxes;
  return (list[unit.index] as number[]).slice();
}

/** The row, column and box a cell is in, as unit indexes. */
function unitsOf(cell: number, size: SudokuSize): number[] {
  const { boxOf } = sudokuGeometry(size);
  return [Math.floor(cell / size), size + (cell % size), 2 * size + (boxOf[cell] as number)];
}

function sizeOf(grid: readonly number[]): SudokuSize {
  if (grid.length === 36) return 6;
  if (grid.length === 81) return 9;
  throw new Error(`A sudoku grid has 36 or 81 cells, not ${grid.length}`);
}

/** The first cell among `cells` holding `digit`. */
function holding(values: readonly number[], cells: readonly number[], digit: number): number | undefined {
  return cells.find((c) => values[c] === digit);
}

/** Only number: for every other digit, one neighbour that already holds it. */
function onlyNumber(state: SolverState, cell: number, digit: number): SudokuHintStep {
  const { size, values } = state;
  const { units } = sudokuGeometry(size);
  const mine = unitsOf(cell, size);
  // Look here: the unit around the cell that is fullest, so the most numbers are already visible.
  const unit = mine.reduce((best, u) =>
    (units[u] as number[]).filter((c) => values[c]).length > (units[best] as number[]).filter((c) => values[c]).length ? u : best,
  );
  const searchOrder = [unit, ...mine.filter((u) => u !== unit)].flatMap((u) => units[u] as number[]);
  const reasons = new Set<number>();
  for (let other = 1; other <= size; other++) {
    if (other === digit) continue;
    const at = holding(values, searchOrder, other);
    if (at !== undefined) reasons.add(at);
  }
  return {
    technique: 'only_number',
    digit,
    target_cells: [cell],
    reason_cells: [...reasons],
    unit: sudokuUnitRef(unit, size),
  };
}

/** Only spot: for every other open square in the unit, the digit that already blocks it. */
function onlySpot(state: SolverState, cell: number, digit: number, unitIndex: number): SudokuHintStep {
  const { size, values } = state;
  const { units, peers } = sudokuGeometry(size);
  const unit = units[unitIndex] as number[];
  const reasons = new Set<number>();
  for (const other of unit) {
    if (other === cell || values[other]) continue;
    const at = holding(values, (peers[other] as number[]).filter((p) => !unit.includes(p)), digit);
    if (at !== undefined) reasons.add(at);
  }
  return {
    technique: 'only_spot',
    digit,
    target_cells: [cell],
    reason_cells: [...reasons],
    unit: sudokuUnitRef(unitIndex, size),
  };
}

function advanced(first: SolverStep, work: SolverState): SudokuHintStep | null {
  const { size } = work;
  const naked = findNakedSingle(work);
  const hidden = naked ? null : findHiddenSingle(work);
  const single = naked ?? hidden;
  if (!single) return null;
  const then = naked
    ? { technique: 'only_number' as const, unit: sudokuUnitRef(unitsOf(naked.cell, size)[0] as number, size) }
    : { technique: 'only_spot' as const, unit: sudokuUnitRef((hidden as { unit: number }).unit, size) };
  const base = { digit: single.digit, target_cells: [single.cell], then };
  if (first.technique === 'naked_pair') {
    return { ...base, technique: 'pair', reason_cells: [...first.cells], unit: sudokuUnitRef(first.unit, size), pair_digits: first.digits };
  }
  if (first.technique === 'pointing' || first.technique === 'claiming') {
    const box = sudokuUnitRef(first.box, size);
    const line = sudokuUnitRef(first.line, size);
    const confined_by = first.technique === 'pointing' ? 'box' : 'line';
    return {
      ...base,
      technique: 'lined_up',
      reason_cells: first.spots.slice(),
      unit: confined_by === 'box' ? box : line,
      lined_up: { digit: first.digit, box, line, confined_by },
    };
  }
  return null;
}

/**
 * The next step a player could take from `grid` (givens + entries, 0 for empty), using the
 * grader's techniques in the grader's order: Only number, Only spot, then Pair or Lined up. For Pair
 * and Lined up, the step explains the first one needed and places the digit it unlocks.
 *
 * `candidates` (a bitmask per cell, bit d-1) defaults to what the grid allows. Returns null when
 * the grid is full or these techniques find nothing (only possible when an entry is wrong).
 */
export function nextStep(grid: readonly number[], candidates?: readonly number[]): SudokuHintStep | null {
  const size = sizeOf(grid);
  const state = createSolverState(grid, size);
  if (candidates) state.candidates = candidates.map((mask, i) => (grid[i] ? 0 : mask));

  const naked = findNakedSingle(state);
  if (naked) return onlyNumber(state, naked.cell, naked.digit);
  const hidden = findHiddenSingle(state);
  if (hidden) return onlySpot(state, hidden.cell, hidden.digit, hidden.unit);

  // Pair and Lined up only remove candidates; keep going until a single appears.
  const work: SolverState = { size, values: state.values.slice(), candidates: state.candidates.slice() };
  let first: SolverStep | null = null;
  for (let i = 0; i < size * size * size; i++) {
    const step = applyNakedPair(work) ?? applyPointing(work) ?? applyClaiming(work);
    if (!step) return null;
    first ??= step;
    const found = advanced(first, work);
    if (found) return found;
  }
  return null;
}
