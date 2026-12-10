import { mosaicDistinctRotations, rotateMosaicShape } from './shape';
import { solveMosaic, type MosaicSolverTile } from './solver';
import type { MosaicCellPair, MosaicRotation } from './types';

/**
 * Teaching hints, worked out from the player's own board with the solver. Pure.
 *
 * - If the remaining tiles can't finish the board, a tile is in the way: `mosaicTileInTheWay`.
 * - Otherwise the step is about the most constrained empty square (the one the fewest tile
 *   placements can cover), and the tile that covers it in one way of finishing from here.
 */

/** What a square looks like from inside the empty space: shapes the wording of "Here's why". */
export type MosaicSpotKind = 'corner' | 'edge' | 'gap' | 'spot';

export interface MosaicHintStep {
  /** The tile "Show me" places (its index in puzzle.pieces). */
  tile: number;
  /** Where its anchor goes, and its turn. */
  row: number;
  col: number;
  rotation: MosaicRotation;
  /** The most constrained empty square: what "Look here" is about. */
  focus_cell: number;
  /** What "Look here" highlights: the focus square and the empty squares around it. */
  area_cells: number[];
  /** The squares the tile covers, highlighted at "Here's why". */
  target_cells: number[];
  /** True when exactly one remaining tile can physically cover the focus square, in any turn. */
  only_one: boolean;
  spot: MosaicSpotKind;
}

/** The board as the hints see it. */
export interface MosaicHintBoard {
  rows: number;
  cols: number;
  /** Per square: the tile index covering it, or -1. */
  cover: readonly number[];
  /** Shapes of every tile, by index. */
  shapes: readonly (readonly MosaicCellPair[])[];
  /** Tile indexes not on the board. */
  remaining: readonly number[];
}

function solverInput(board: MosaicHintBoard, without: number[] = []) {
  const covered = board.cover.map((t) => t !== -1 && !without.includes(t));
  const tiles: MosaicSolverTile[] = [...board.remaining, ...without].map((index) => ({ index, shape: board.shapes[index] as MosaicCellPair[] }));
  return { rows: board.rows, cols: board.cols, covered, tiles };
}

/** True when the remaining tiles can finish this board. */
export function mosaicCanFinish(board: MosaicHintBoard): boolean {
  return solveMosaic(solverInput(board)).solvable;
}

/**
 * The tile to suggest lifting when the board can't be finished: the most recently placed tile
 * whose removal makes it finishable again. If no single tile does that, the most recently placed
 * tile (lifting it is always a step back towards a board that can be finished). Clue tiles are
 * never suggested. `order` is the player's tiles, oldest first.
 */
export function mosaicTileInTheWay(board: MosaicHintBoard, order: readonly number[]): number | null {
  for (let i = order.length - 1; i >= 0; i--) {
    const tile = order[i] as number;
    if (solveMosaic(solverInput(board, [tile])).solvable) return tile;
  }
  return order[order.length - 1] ?? null;
}

interface Fit {
  tile: number;
  cells: number[];
}

/** Every way a remaining tile can physically cover `cell` (on the board, over empty squares only). */
function fitsCovering(board: MosaicHintBoard, cell: number): Fit[] {
  const { rows, cols, cover } = board;
  const r0 = Math.floor(cell / cols);
  const c0 = cell % cols;
  const out: Fit[] = [];
  for (const tile of board.remaining) {
    const shape = board.shapes[tile] as MosaicCellPair[];
    for (const rotation of mosaicDistinctRotations(shape)) {
      const turned = rotateMosaicShape(shape, rotation);
      for (const [pr, pc] of turned) {
        const cells: number[] = [];
        let ok = true;
        for (const [r, c] of turned) {
          const rr = r0 + r - pr;
          const cc = c0 + c - pc;
          if (rr < 0 || rr >= rows || cc < 0 || cc >= cols || cover[rr * cols + cc] !== -1) {
            ok = false;
            break;
          }
          cells.push(rr * cols + cc);
        }
        if (ok) out.push({ tile, cells });
      }
    }
  }
  return out;
}

function spotKind(board: MosaicHintBoard, cell: number): MosaicSpotKind {
  const { rows, cols, cover } = board;
  const r = Math.floor(cell / cols);
  const c = cell % cols;
  const blocked = (rr: number, cc: number) => rr < 0 || rr >= rows || cc < 0 || cc >= cols || cover[rr * cols + cc] !== -1;
  const up = blocked(r - 1, c);
  const down = blocked(r + 1, c);
  const left = blocked(r, c - 1);
  const right = blocked(r, c + 1);
  const sides = [up, down, left, right].filter(Boolean).length;
  if (sides >= 3) return 'gap';
  if (sides === 2 && (up || down) && (left || right)) return 'corner';
  if (sides >= 1) return 'edge';
  return 'spot';
}

function areaAround(board: MosaicHintBoard, cell: number): number[] {
  const { rows, cols, cover } = board;
  const r = Math.floor(cell / cols);
  const c = cell % cols;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && cover[rr * cols + cc] === -1) out.push(rr * cols + cc);
    }
  }
  return out;
}

export type MosaicNextHint = { kind: 'step'; step: MosaicHintStep } | { kind: 'in_the_way' } | { kind: 'full' };

/** The next hint from the player's board: a step, a tile in the way, or nothing (board full). */
export function nextMosaicHint(board: MosaicHintBoard): MosaicNextHint {
  const empty = board.cover.flatMap((t, i) => (t === -1 ? [i] : []));
  if (empty.length === 0) return { kind: 'full' };
  const solved = solveMosaic(solverInput(board));
  if (!solved.completion) return { kind: 'in_the_way' };

  // The most constrained empty square: fewest placements cover it (earliest in reading order on a tie).
  let focus = empty[0] as number;
  let fits = fitsCovering(board, focus);
  for (const cell of empty.slice(1)) {
    const here = fitsCovering(board, cell);
    if (here.length < fits.length) {
      focus = cell;
      fits = here;
    }
  }

  const { cols } = board;
  const answer = solved.completion.find((p) => {
    const shape = board.shapes[p.index] as MosaicCellPair[];
    const turned = rotateMosaicShape(shape, p.rotation);
    const [ar, ac] = turned[0] as MosaicCellPair;
    return turned.some(([r, c]) => (p.row + r - ar) * cols + p.col + c - ac === focus);
  });
  if (!answer) return { kind: 'in_the_way' };
  const turned = rotateMosaicShape(board.shapes[answer.index] as MosaicCellPair[], answer.rotation);
  const [ar, ac] = turned[0] as MosaicCellPair;
  return {
    kind: 'step',
    step: {
      tile: answer.index,
      row: answer.row,
      col: answer.col,
      rotation: answer.rotation,
      focus_cell: focus,
      area_cells: areaAround(board, focus),
      target_cells: turned.map(([r, c]) => (answer.row + r - ar) * cols + answer.col + c - ac).sort((a, b) => a - b),
      only_one: new Set(fits.map((f) => f.tile)).size === 1,
      spot: spotKind(board, focus),
    },
  };
}
