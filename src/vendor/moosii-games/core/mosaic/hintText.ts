import type { MosaicSpotKind } from './hints';

/**
 * Every player-facing word of the Mosaic hints and messages. Plain language, nothing that reads
 * as failing. Placeholders in braces are filled by messages.ts: {tile} "tile 3", {Tile} "Tile 3",
 * {shape} "L-shape", {cell} "row 2 column 4", {spot} "corner" | "edge" | "gap" | "spot",
 * {turn} ", rotated 90" or "", {degrees} 0 | 90 | 180 | 270, {squares} "four squares".
 */

export const MOSAIC_HINT_LEVEL_TITLES = {
  1: 'Look here',
  2: 'Here’s why',
  3: 'Show me',
} as const;

export const MOSAIC_HINT_TEMPLATES = {
  only_one: 'Only one of your tiles fits this {spot}: {tile}, the {shape}. The outlined squares show where it goes.',
  fits_here: 'This tile fits here: {tile}, the {shape}. The outlined squares show where it goes.',
} as const;

export const MOSAIC_SPOT_WORDS: Record<MosaicSpotKind, string> = {
  corner: 'corner',
  edge: 'edge',
  gap: 'gap',
  spot: 'spot',
};

/** Spoken at level 1, where the screen shows only the highlight. */
export const MOSAIC_HINT_LOOK_SPOKEN = 'Look here: around {cell}.';

/** Spoken when level 3 places the tile. */
export const MOSAIC_HINT_SHOW_SPOKEN = 'Show me: {tile} placed at {cell}{turn}.';

/** Offered instead of a step when the remaining tiles can't finish the board. */
export const MOSAIC_IN_THE_WAY_OFFER = 'One of your tiles is in the way — want to see which?';
export const MOSAIC_IN_THE_WAY_SHOWN = 'This one is in the way: {tile}. Tap it to lift it back to the tray.';
export const MOSAIC_IN_THE_WAY_YES = 'Yes, show me';
export const MOSAIC_IN_THE_WAY_NO = 'No thanks';
export const MOSAIC_HINT_CLOSE = 'Close hint';

/** The Hint button says what the next tap does. */
export const MOSAIC_HINT_BUTTON = {
  start: 'Hint',
  why: 'Hint: Here’s why',
  show: 'Hint: Show me',
} as const;

/** Added to a square's accessible name while a hint highlights it. */
export const MOSAIC_HINT_CELL_LABELS = {
  area: 'hint area',
  target: 'hint: the tile goes here',
  in_the_way: 'in the way',
} as const;

export const MOSAIC_MESSAGES = {
  pick_tile: 'Pick a tile from the tray first.',
  off_board: 'That won’t fit there: part of it would go past the edge. Try another square, or turn it.',
  overlap: 'That won’t fit there: it would cover another tile. Try another square, or turn it.',
  locked: 'That tile is part of the puzzle, so it stays where it is.',
  selected: '{Tile} picked: {shape}, {squares}{turn}. Tap a square to place its dot there.',
  deselected: '{Tile} no longer picked.',
  turned: '{Tile} turned to {degrees} degrees.',
  placed: '{Tile} placed at {cell}.',
  lifted: '{Tile} lifted back to the tray.',
  undone: 'Undone.',
  nothing_to_undo: 'Nothing to undo.',
  solved: 'The mosaic is complete.',
  revealed: 'Here is the finished mosaic.',
} as const;
