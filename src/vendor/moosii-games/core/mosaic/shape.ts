import { MOSAIC_ROTATIONS } from './constants';
import type { MosaicCellPair, MosaicPlacement, MosaicRotation } from './types';

/**
 * Tile geometry. A shape is a list of [row, col] squares. Everything here is pure and works on
 * plain arrays, so the solver, the engine and the generator all agree on what a turn means.
 *
 * The anchor rule: after turning, a tile's anchor is the leftmost square of its top row (its
 * first square in reading order). A placement puts the anchor on the chosen board cell. The
 * anchor is always a real square of the tile, so it can be drawn as a dot and tapped onto a cell.
 */

/** Sort squares into reading order: top to bottom, then left to right. */
export function mosaicReadingOrder(cells: readonly MosaicCellPair[]): MosaicCellPair[] {
  return cells.map(([r, c]) => [r, c] as MosaicCellPair).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** Shift so the top row is 0 and the left column is 0, in reading order. */
export function normaliseMosaicShape(cells: readonly MosaicCellPair[]): MosaicCellPair[] {
  const minR = Math.min(...cells.map(([r]) => r));
  const minC = Math.min(...cells.map(([, c]) => c));
  return mosaicReadingOrder(cells.map(([r, c]) => [r - minR, c - minC]));
}

/** Turn a shape clockwise by `rotation` degrees, normalised. */
export function rotateMosaicShape(cells: readonly MosaicCellPair[], rotation: MosaicRotation): MosaicCellPair[] {
  let out = cells.map(([r, c]) => [r, c] as MosaicCellPair);
  for (let turn = 0; turn < rotation / 90; turn++) out = out.map(([r, c]) => [c, -r]);
  return normaliseMosaicShape(out);
}

/** The next clockwise quarter turn. */
export function nextMosaicRotation(rotation: MosaicRotation): MosaicRotation {
  return MOSAIC_ROTATIONS[(MOSAIC_ROTATIONS.indexOf(rotation) + 1) % MOSAIC_ROTATIONS.length] as MosaicRotation;
}

/** A stable text key for a normalised shape, e.g. "0,0;0,1;1,0". */
export function mosaicShapeKey(cells: readonly MosaicCellPair[]): string {
  return normaliseMosaicShape(cells)
    .map(([r, c]) => `${r},${c}`)
    .join(';');
}

/** Board squares a tile covers at a placement (anchor on row, col). May fall off the board. */
export function mosaicPlacedCells(shape: readonly MosaicCellPair[], placement: Pick<MosaicPlacement, 'row' | 'col' | 'rotation'>): MosaicCellPair[] {
  const turned = rotateMosaicShape(shape, placement.rotation);
  const [ar, ac] = turned[0] as MosaicCellPair;
  return turned.map(([r, c]) => [placement.row + r - ar, placement.col + c - ac]);
}

/** The anchor's offset from the turned shape's top-left: always [0, k]. */
export function mosaicAnchorOf(shape: readonly MosaicCellPair[], rotation: MosaicRotation): MosaicCellPair {
  return rotateMosaicShape(shape, rotation)[0] as MosaicCellPair;
}

/** True when every square touches another by a side (4-connected). */
export function isMosaicShapeConnected(cells: readonly MosaicCellPair[]): boolean {
  if (cells.length === 0) return false;
  const keys = new Set(cells.map(([r, c]) => `${r},${c}`));
  const seen = new Set<string>();
  const stack: MosaicCellPair[] = [cells[0] as MosaicCellPair];
  while (stack.length) {
    const [r, c] = stack.pop() as MosaicCellPair;
    const key = `${r},${c}`;
    if (seen.has(key) || !keys.has(key)) continue;
    seen.add(key);
    stack.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]);
  }
  return seen.size === keys.size;
}

/** The distinct turns of a shape: 1 (square, plus), 2 (straight line) or 4. Turns that look identical are dropped. */
export function mosaicDistinctRotations(cells: readonly MosaicCellPair[]): MosaicRotation[] {
  const seen = new Set<string>();
  return MOSAIC_ROTATIONS.filter((rotation) => {
    const key = mosaicShapeKey(rotateMosaicShape(cells, rotation));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** A key that is the same for every turn of a shape (not for its mirror image: tiles never flip). */
export function mosaicTurnKey(cells: readonly MosaicCellPair[]): string {
  return MOSAIC_ROTATIONS.map((rotation) => mosaicShapeKey(rotateMosaicShape(cells, rotation))).sort()[0] as string;
}

function mirror(cells: readonly MosaicCellPair[]): MosaicCellPair[] {
  return normaliseMosaicShape(cells.map(([r, c]) => [r, -c]));
}

/** A key that is the same for every turn and mirror image: used only to give a shape its plain name. */
function familyKey(cells: readonly MosaicCellPair[]): string {
  return [mosaicTurnKey(cells), mosaicTurnKey(mirror(cells))].sort()[0] as string;
}

/**
 * Plain descriptive names for every connected shape of 3, 4 and 5 squares, by family (a shape and
 * its mirror image share a name). Drawn as rows of # for readability.
 */
const NAMED_SHAPES: [string, string][] = [
  ['###', 'straight line'],
  ['##|#.', 'corner'],
  ['####', 'straight line'],
  ['##|##', 'square'],
  ['###|#..', 'L-shape'],
  ['###|.#.', 'T-shape'],
  ['.##|##.', 'zigzag'],
  ['#####', 'straight line'],
  ['####|#...', 'long L-shape'],
  ['##|##|#.', 'square with a tail'],
  ['###|.#.|.#.', 'tall T-shape'],
  ['#.#|###', 'U-shape'],
  ['#..|#..|###', 'big corner'],
  ['#..|##.|.##', 'staircase'],
  ['.#.|###|.#.', 'plus'],
  ['####|.#..', 'line with a bump'],
  ['##.|.#.|.##', 'big zigzag'],
  ['.##|##.|.#.', 'twisted shape'],
  ['###.|..##', 'shifted line'],
];

function fromPicture(picture: string): MosaicCellPair[] {
  const out: MosaicCellPair[] = [];
  picture.split('|').forEach((line, r) => [...line].forEach((ch, c) => ch === '#' && out.push([r, c])));
  return out;
}

const NAMES = new Map(NAMED_SHAPES.map(([picture, name]) => [familyKey(fromPicture(picture)), name]));

/** Plain name for a shape, e.g. "L-shape" or "straight line". */
export function mosaicShapeName(cells: readonly MosaicCellPair[]): string {
  return NAMES.get(familyKey(cells)) ?? 'tile';
}

/** All the named families, for tests. */
export function mosaicNamedShapes(): { cells: MosaicCellPair[]; name: string }[] {
  return NAMED_SHAPES.map(([picture, name]) => ({ cells: normaliseMosaicShape(fromPicture(picture)), name }));
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five'];

/** "three squares", "four squares", "five squares". */
export function mosaicSquaresText(count: number): string {
  return `${NUMBER_WORDS[count] ?? String(count)} squares`;
}
