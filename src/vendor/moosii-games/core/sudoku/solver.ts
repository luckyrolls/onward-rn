import { sudokuGeometry } from './grid';
import type { SudokuSize } from './types';

/**
 * Logical solver and grader. It never guesses or backtracks: it only applies the techniques below,
 * and always exhausts singles before trying anything harder, so an advanced step appears in the
 * result only when singles alone were stuck.
 */

export type SudokuTechnique = 'naked_single' | 'hidden_single' | 'naked_pair' | 'pointing' | 'claiming';

/** "singles": singles alone solve it. "advanced": at least one pair or pointing/claiming step is needed. */
export type SudokuGrade = 'singles' | 'advanced';

export type SolverStep =
  | { technique: 'naked_single' | 'hidden_single'; cell: number; digit: number }
  | {
      technique: 'naked_pair';
      removed: { cell: number; digit: number }[];
      /** The two cells, their unit (an index into `sudokuGeometry().units`) and their two digits. */
      cells: [number, number];
      unit: number;
      digits: [number, number];
    }
  | {
      technique: 'pointing' | 'claiming';
      removed: { cell: number; digit: number }[];
      digit: number;
      /**
       * Indexes into `sudokuGeometry().units`. Pointing: in `box`, the digit is confined to `line`.
       * Claiming: in `line`, the digit is confined to `box`.
       */
      box: number;
      line: number;
      /** The cells where the digit can still go, inside the confining unit. */
      spots: number[];
    };

export interface SolverState {
  size: SudokuSize;
  /** 0 for empty. */
  values: number[];
  /** For each cell, a bitmask of possible digits (bit d-1); 0 once filled. */
  candidates: number[];
}

export interface LogicalSolveResult {
  solved: boolean;
  /** null when the logical techniques couldn't finish. */
  grade: SudokuGrade | null;
  grid: number[];
  steps: SolverStep[];
}

const bit = (digit: number) => 1 << (digit - 1);
const popcount = (n: number) => {
  let c = 0;
  for (let v = n; v; v &= v - 1) c++;
  return c;
};
const onlyDigit = (mask: number) => Math.log2(mask) + 1;
const digitsIn = (mask: number, size: number) => Array.from({ length: size }, (_, i) => i + 1).filter((d) => mask & bit(d));

export function createSolverState(givens: readonly number[], size: SudokuSize): SolverState {
  const { peers } = sudokuGeometry(size);
  const all = (1 << size) - 1;
  const values = givens.slice();
  const candidates = values.map((v, cell) => {
    if (v) return 0;
    let mask = all;
    for (const p of peers[cell] as number[]) {
      const d = values[p] as number;
      if (d) mask &= ~bit(d);
    }
    return mask;
  });
  return { size, values, candidates };
}

function place(state: SolverState, cell: number, digit: number): void {
  const { peers } = sudokuGeometry(state.size);
  state.values[cell] = digit;
  state.candidates[cell] = 0;
  for (const p of peers[cell] as number[]) state.candidates[p] = (state.candidates[p] as number) & ~bit(digit);
}

/** The first cell with one candidate left, without placing it. */
export function findNakedSingle(state: SolverState): { cell: number; digit: number } | null {
  for (let cell = 0; cell < state.candidates.length; cell++) {
    const mask = state.candidates[cell] as number;
    if (mask && popcount(mask) === 1) return { cell, digit: onlyDigit(mask) };
  }
  return null;
}

/** The first digit with only one possible cell in a unit, without placing it. `unit` indexes `units`. */
export function findHiddenSingle(state: SolverState): { cell: number; digit: number; unit: number } | null {
  const { units } = sudokuGeometry(state.size);
  for (let u = 0; u < units.length; u++) {
    const unit = units[u] as number[];
    for (let digit = 1; digit <= state.size; digit++) {
      const spots = unit.filter((cell) => (state.candidates[cell] as number) & bit(digit));
      if (spots.length === 1) return { cell: spots[0] as number, digit, unit: u };
    }
  }
  return null;
}

/** A cell with one candidate left. Places it and returns the step, or returns null. */
export function applyNakedSingle(state: SolverState): SolverStep | null {
  const found = findNakedSingle(state);
  if (!found) return null;
  place(state, found.cell, found.digit);
  return { technique: 'naked_single', cell: found.cell, digit: found.digit };
}

/** A digit with only one possible cell in a unit. Places it and returns the step, or returns null. */
export function applyHiddenSingle(state: SolverState): SolverStep | null {
  const found = findHiddenSingle(state);
  if (!found) return null;
  place(state, found.cell, found.digit);
  return { technique: 'hidden_single', cell: found.cell, digit: found.digit };
}

function removeFrom(state: SolverState, cells: readonly number[], mask: number): { cell: number; digit: number }[] {
  const removed: { cell: number; digit: number }[] = [];
  for (const cell of cells) {
    const hit = (state.candidates[cell] as number) & mask;
    if (!hit) continue;
    state.candidates[cell] = (state.candidates[cell] as number) & ~hit;
    for (let digit = 1; digit <= state.size; digit++) if (hit & bit(digit)) removed.push({ cell, digit });
  }
  return removed;
}

/** Two cells in a unit with the same two candidates: remove those digits from the rest of the unit. */
export function applyNakedPair(state: SolverState): SolverStep | null {
  const { units } = sudokuGeometry(state.size);
  for (let u = 0; u < units.length; u++) {
    const unit = units[u] as number[];
    const pairs = unit.filter((cell) => popcount(state.candidates[cell] as number) === 2);
    for (let i = 0; i < pairs.length; i++) {
      for (let j = i + 1; j < pairs.length; j++) {
        const a = pairs[i] as number;
        const b = pairs[j] as number;
        const mask = state.candidates[a] as number;
        if (mask !== state.candidates[b]) continue;
        const removed = removeFrom(state, unit.filter((c) => c !== a && c !== b), mask);
        if (removed.length) {
          const digits = digitsIn(mask, state.size) as [number, number];
          return { technique: 'naked_pair', removed, cells: [a, b], unit: u, digits };
        }
      }
    }
  }
  return null;
}

/** In a box, a digit confined to one row or column: remove it from the rest of that line. */
export function applyPointing(state: SolverState): SolverStep | null {
  const { boxes, units } = sudokuGeometry(state.size);
  const { size } = state;
  for (let b = 0; b < boxes.length; b++) {
    const box = boxes[b] as number[];
    for (let digit = 1; digit <= size; digit++) {
      const spots = box.filter((cell) => (state.candidates[cell] as number) & bit(digit));
      if (spots.length < 2) continue;
      const first = spots[0] as number;
      // Unit indexes: rows are 0..size-1, columns size..2*size-1.
      const lines = [
        new Set(spots.map((c) => Math.floor(c / size))).size === 1 ? Math.floor(first / size) : null,
        new Set(spots.map((c) => c % size)).size === 1 ? size + (first % size) : null,
      ];
      for (const line of lines) {
        if (line === null) continue;
        const removed = removeFrom(state, (units[line] as number[]).filter((c) => !box.includes(c)), bit(digit));
        if (removed.length) return { technique: 'pointing', removed, digit, box: 2 * size + b, line, spots };
      }
    }
  }
  return null;
}

/** In a row or column, a digit confined to one box: remove it from the rest of that box. */
export function applyClaiming(state: SolverState): SolverStep | null {
  const { boxes, rows, cols, boxOf } = sudokuGeometry(state.size);
  const lines = [...rows, ...cols];
  for (let l = 0; l < lines.length; l++) {
    const line = lines[l] as number[];
    for (let digit = 1; digit <= state.size; digit++) {
      const spots = line.filter((cell) => (state.candidates[cell] as number) & bit(digit));
      if (spots.length < 2) continue;
      const inBoxes = new Set(spots.map((c) => boxOf[c] as number));
      if (inBoxes.size !== 1) continue;
      const b = boxOf[spots[0] as number] as number;
      const box = boxes[b] as number[];
      const removed = removeFrom(state, box.filter((c) => !line.includes(c)), bit(digit));
      if (removed.length) return { technique: 'claiming', removed, digit, box: 2 * state.size + b, line: l, spots };
    }
  }
  return null;
}

/**
 * Solve without guessing. Singles always come first. Advanced techniques are used only when
 * `allowAdvanced` is set and singles are stuck.
 */
export function solveLogically(
  givens: readonly number[],
  size: SudokuSize,
  options: { allowAdvanced?: boolean } = {},
): LogicalSolveResult {
  const { allowAdvanced = true } = options;
  const state = createSolverState(givens, size);
  const steps: SolverStep[] = [];
  for (;;) {
    const step =
      applyNakedSingle(state) ??
      applyHiddenSingle(state) ??
      (allowAdvanced ? (applyNakedPair(state) ?? applyPointing(state) ?? applyClaiming(state)) : null);
    if (!step) break;
    steps.push(step);
  }
  const solved = state.values.every((v) => v !== 0);
  const usedAdvanced = steps.some((s) => s.technique === 'naked_pair' || s.technique === 'pointing' || s.technique === 'claiming');
  return { solved, grade: solved ? (usedAdvanced ? 'advanced' : 'singles') : null, grid: state.values, steps };
}
