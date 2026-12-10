import { mosaicDistinctRotations, mosaicShapeKey, mosaicTurnKey, rotateMosaicShape } from './shape';
import type { MosaicCellPair, MosaicRotation } from './types';

/**
 * Exact cover by backtracking, from any partly filled board. Pure; used by the validator, the hints
 * and the generator. It always fills the first empty square in reading order, and that square can
 * only be covered by a tile's first square in reading order, which is exactly the tile's anchor.
 * So each step tries every remaining tile, in each of its distinct turns, with its anchor there.
 * Identical tiles are tried once, and any empty region too small for a tile ends the branch early.
 */

export interface MosaicSolverTile {
  /** The caller's own number for the tile (its index in puzzle.pieces). */
  index: number;
  /** The tile's shape as authored (normalised). */
  shape: readonly MosaicCellPair[];
}

export interface MosaicSolverInput {
  rows: number;
  cols: number;
  /** One flag per board square, row by row: true when already covered. */
  covered: readonly boolean[];
  /** The tiles still to place. */
  tiles: readonly MosaicSolverTile[];
}

/** A tile placed by the solver: its index, its turn and where its anchor goes. */
export interface MosaicSolverPlacement {
  index: number;
  row: number;
  col: number;
  rotation: MosaicRotation;
}

export interface MosaicSolveResult {
  /** True when the remaining tiles can cover every empty square exactly. */
  solvable: boolean;
  /** One way to finish, or null. */
  completion: MosaicSolverPlacement[] | null;
  /** Search steps taken: for timing reports and tests. */
  nodes: number;
}

interface Orientation {
  /** The turned shape's key: the same for identical tiles authored in different turns. */
  key: string;
  /** Offsets from the anchor, in reading order (the first is always [0, 0]). */
  offsets: MosaicCellPair[];
}

interface Group {
  /** Tile indexes with this shape (up to a turn), still unplaced. */
  indexes: number[];
  size: number;
  orientations: Orientation[];
}

/**
 * Groups identical tiles, and records for each tile which of its own turns gives each orientation
 * (two identical tiles may be authored in different turns).
 */
function groupsOf(tiles: readonly MosaicSolverTile[], turnFor: Map<number, Map<string, MosaicRotation>>): Group[] {
  const byKey = new Map<string, Group>();
  for (const tile of tiles) {
    const own = new Map<string, MosaicRotation>();
    for (const rotation of mosaicDistinctRotations(tile.shape)) own.set(mosaicShapeKey(rotateMosaicShape(tile.shape, rotation)), rotation);
    turnFor.set(tile.index, own);
    const key = mosaicTurnKey(tile.shape);
    const existing = byKey.get(key);
    if (existing) {
      existing.indexes.push(tile.index);
      continue;
    }
    const orientations = mosaicDistinctRotations(tile.shape).map((rotation) => {
      const turned = rotateMosaicShape(tile.shape, rotation);
      const [ar, ac] = turned[0] as MosaicCellPair;
      return { key: mosaicShapeKey(turned), offsets: turned.map(([r, c]) => [r - ar, c - ac] as MosaicCellPair) };
    });
    byKey.set(key, { indexes: [tile.index], size: tile.shape.length, orientations });
  }
  // Bigger tiles first: they are harder to fit, so dead ends show up sooner.
  return [...byKey.values()].sort((a, b) => b.size - a.size);
}

/** Every empty region (4-connected) holds at least `min` squares. */
function regionsBigEnough(cells: Uint8Array, rows: number, cols: number, min: number, seen: Uint8Array, stack: Int32Array): boolean {
  seen.fill(0);
  for (let start = 0; start < cells.length; start++) {
    if (cells[start] || seen[start]) continue;
    let size = 0;
    let top = 0;
    const visit = (n: number) => {
      if (cells[n] || seen[n]) return;
      seen[n] = 1;
      stack[top++] = n;
    };
    visit(start);
    while (top > 0) {
      const at = stack[--top] as number;
      size++;
      const r = Math.floor(at / cols);
      const c = at % cols;
      if (r > 0) visit(at - cols);
      if (r < rows - 1) visit(at + cols);
      if (c > 0) visit(at - 1);
      if (c < cols - 1) visit(at + 1);
    }
    if (size < min) return false;
  }
  return true;
}

/**
 * Search from a partly filled board. Stops after `limit` completions (1 to find one, more to
 * count). Calls `found` with each completion.
 */
function search(input: MosaicSolverInput, limit: number, found: (placements: MosaicSolverPlacement[]) => void): number {
  const { rows, cols, tiles } = input;
  const cells = Uint8Array.from(input.covered, (b) => (b ? 1 : 0));
  const emptyCount = cells.length - cells.reduce((n, v) => n + v, 0);
  const tileCells = tiles.reduce((n, t) => n + t.shape.length, 0);
  if (emptyCount !== tileCells) return 0;
  const turnFor = new Map<number, Map<string, MosaicRotation>>();
  const groups = groupsOf(tiles, turnFor);
  const minSize = Math.min(...tiles.map((t) => t.shape.length), Infinity);
  const seen = new Uint8Array(cells.length);
  const stack = new Int32Array(cells.length);
  const path: MosaicSolverPlacement[] = [];
  let solutions = 0;
  let nodes = 0;

  const fill = (from: number): boolean => {
    nodes++;
    let at = from;
    while (at < cells.length && cells[at]) at++;
    if (at === cells.length) {
      solutions++;
      found(path.slice());
      return solutions >= limit;
    }
    const r = Math.floor(at / cols);
    const c = at % cols;
    for (const group of groups) {
      if (group.indexes.length === 0) continue;
      for (const o of group.orientations) {
        let fits = true;
        for (const [dr, dc] of o.offsets) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || rr >= rows || cc < 0 || cc >= cols || cells[rr * cols + cc]) {
            fits = false;
            break;
          }
        }
        if (!fits) continue;
        for (const [dr, dc] of o.offsets) cells[(r + dr) * cols + c + dc] = 1;
        const index = group.indexes.pop() as number;
        path.push({ index, row: r, col: c, rotation: turnFor.get(index)?.get(o.key) ?? 0 });
        const done = (path.length === tiles.length || regionsBigEnough(cells, rows, cols, minSize, seen, stack)) && fill(at + 1);
        path.pop();
        group.indexes.push(index);
        for (const [dr, dc] of o.offsets) cells[(r + dr) * cols + c + dc] = 0;
        if (done) return true;
      }
    }
    return false;
  };

  fill(0);
  return nodes;
}

/** Whether the remaining tiles can finish the board, and one way to do it. */
export function solveMosaic(input: MosaicSolverInput): MosaicSolveResult {
  let completion: MosaicSolverPlacement[] | null = null;
  const nodes = search(input, 1, (p) => {
    completion = p;
  });
  return { solvable: completion !== null, completion, nodes };
}

/**
 * How many different finished boards the remaining tiles can make, up to `limit`. Swapping two
 * identical tiles doesn't count as different.
 */
export function countMosaicCompletions(input: MosaicSolverInput, limit: number): number {
  let count = 0;
  search(input, limit, () => {
    count++;
  });
  return count;
}
