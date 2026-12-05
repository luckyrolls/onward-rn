import { SUDOKU_EMPTY } from './constants';
import type { SudokuSize } from './types';

export interface SudokuGeometry {
  size: SudokuSize;
  boxRows: number;
  boxCols: number;
  /** Every row, column and box, as lists of cell indices. */
  units: number[][];
  rows: number[][];
  cols: number[][];
  boxes: number[][];
  /** For each cell: the other cells sharing its row, column or box. */
  peers: number[][];
  /** For each cell: which box it is in. */
  boxOf: number[];
}

const cache = new Map<number, SudokuGeometry>();

/** Rows, columns and boxes for a board. 6x6 uses 2-row x 3-column boxes; 9x9 uses 3 x 3. */
export function sudokuGeometry(size: SudokuSize): SudokuGeometry {
  const cached = cache.get(size);
  if (cached) return cached;
  const boxRows = size === 6 ? 2 : 3;
  const boxCols = 3;
  const rows: number[][] = Array.from({ length: size }, () => []);
  const cols: number[][] = Array.from({ length: size }, () => []);
  const boxes: number[][] = Array.from({ length: size }, () => []);
  const boxOf: number[] = [];
  for (let cell = 0; cell < size * size; cell++) {
    const r = Math.floor(cell / size);
    const c = cell % size;
    const b = Math.floor(r / boxRows) * (size / boxCols) + Math.floor(c / boxCols);
    (rows[r] as number[]).push(cell);
    (cols[c] as number[]).push(cell);
    (boxes[b] as number[]).push(cell);
    boxOf.push(b);
  }
  const peers = Array.from({ length: size * size }, (_, cell) => {
    const set = new Set<number>([
      ...(rows[Math.floor(cell / size)] as number[]),
      ...(cols[cell % size] as number[]),
      ...(boxes[boxOf[cell] as number] as number[]),
    ]);
    set.delete(cell);
    return [...set];
  });
  const geometry: SudokuGeometry = { size, boxRows, boxCols, units: [...rows, ...cols, ...boxes], rows, cols, boxes, peers, boxOf };
  cache.set(size, geometry);
  return geometry;
}

/** "14..." to numbers, with 0 for an empty cell. */
export function parseSudokuGrid(text: string): number[] {
  return [...text].map((ch) => (ch === SUDOKU_EMPTY ? 0 : Number(ch)));
}

export function formatSudokuGrid(grid: readonly number[]): string {
  return grid.map((d) => (d === 0 ? SUDOKU_EMPTY : String(d))).join('');
}

/** Describes the first repeated digit in a complete grid, or null if the grid is valid. */
export function findGridProblem(grid: readonly number[], size: SudokuSize): string | null {
  const g = sudokuGeometry(size);
  const named: [string, number[][]][] = [['row', g.rows], ['column', g.cols], ['box', g.boxes]];
  for (const [name, units] of named) {
    for (let i = 0; i < units.length; i++) {
      const seen = new Set<number>();
      for (const cell of units[i] as number[]) {
        const d = grid[cell] as number;
        if (seen.has(d)) return `${name} ${i + 1} repeats ${d}`;
        seen.add(d);
      }
    }
  }
  return null;
}

/** Cells that duplicate a digit in their row, column or box. Never looks at the solution. */
export function sudokuConflicts(grid: readonly number[], size: SudokuSize): Set<number> {
  const out = new Set<number>();
  for (const unit of sudokuGeometry(size).units) {
    const seen = new Map<number, number>();
    for (const cell of unit) {
      const d = grid[cell] as number;
      if (d === 0) continue;
      const other = seen.get(d);
      if (other !== undefined) {
        out.add(other);
        out.add(cell);
      } else {
        seen.set(d, cell);
      }
    }
  }
  return out;
}
