import { sudokuGeometry } from './grid';
import type { SudokuSize } from './types';

const popcount = (n: number) => {
  let c = 0;
  for (let v = n; v; v &= v - 1) c++;
  return c;
};

/**
 * Count solutions by backtracking, stopping at `limit`. This is only a uniqueness check: grading
 * never uses it, and the logical solver never guesses.
 */
export function countSudokuSolutions(givens: readonly number[], size: SudokuSize, limit = 2): number {
  const { peers } = sudokuGeometry(size);
  const all = (1 << size) - 1;
  const grid = givens.slice();
  let found = 0;

  const candidatesOf = (cell: number) => {
    let used = 0;
    for (const p of peers[cell] as number[]) {
      const d = grid[p] as number;
      if (d) used |= 1 << (d - 1);
    }
    return all & ~used;
  };

  // Givens that already clash can't have any solution.
  for (let cell = 0; cell < grid.length; cell++) {
    const d = grid[cell] as number;
    if (d && (peers[cell] as number[]).some((p) => grid[p] === d)) return 0;
  }

  const search = (): void => {
    // Always branch on the most constrained empty cell.
    let best = -1;
    let bestMask = 0;
    let bestCount = Infinity;
    for (let cell = 0; cell < grid.length; cell++) {
      if (grid[cell]) continue;
      const mask = candidatesOf(cell);
      const count = popcount(mask);
      if (count < bestCount) {
        best = cell;
        bestMask = mask;
        bestCount = count;
        if (count <= 1) break;
      }
    }
    if (best === -1) {
      found++;
      return;
    }
    for (let d = 1; d <= size && found < limit; d++) {
      if (bestMask & (1 << (d - 1))) {
        grid[best] = d;
        search();
        grid[best] = 0;
      }
    }
  };

  search();
  return found;
}
