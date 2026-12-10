import type { MosaicMessage, MosaicState } from './engine';
import type { MosaicHintStep } from './hints';
import {
  MOSAIC_HINT_LOOK_SPOKEN,
  MOSAIC_HINT_SHOW_SPOKEN,
  MOSAIC_HINT_TEMPLATES,
  MOSAIC_IN_THE_WAY_OFFER,
  MOSAIC_IN_THE_WAY_SHOWN,
  MOSAIC_MESSAGES,
  MOSAIC_SPOT_WORDS,
} from './hintText';
import { mosaicShapeName, mosaicSquaresText } from './shape';
import type { MosaicCellPair, MosaicRotation } from './types';

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "row 2 column 4" for a board square. */
export function mosaicPlace(cell: number, cols: number): string {
  return `row ${Math.floor(cell / cols) + 1} column ${(cell % cols) + 1}`;
}

/** Fill a template's {placeholders}. */
function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

const turnText = (rotation: MosaicRotation) => (rotation === 0 ? '' : `, rotated ${rotation}`);

/** Values every template can use for one tile. */
function tileValues(state: Pick<MosaicState, 'shapes' | 'turns'>, tile: number) {
  const shape = state.shapes[tile] as MosaicCellPair[];
  const rotation = state.turns[tile] as MosaicRotation;
  return {
    tile: `tile ${tile + 1}`,
    Tile: `Tile ${tile + 1}`,
    shape: mosaicShapeName(shape),
    squares: mosaicSquaresText(shape.length),
    turn: turnText(rotation),
    degrees: rotation,
  };
}

/** Accessible name for a tile, e.g. "Tile 3, L-shape, four squares, rotated 90". */
export function mosaicTileLabel(state: Pick<MosaicState, 'shapes' | 'turns'>, tile: number): string {
  const v = tileValues(state, tile);
  return `${v.Tile}, ${v.shape}, ${v.squares}${v.turn}`;
}

/** Accessible name for a board square, e.g. "Row 2 column 4, tile 3" or "Row 1 column 1, empty". */
export function mosaicCellLabel(state: MosaicState, cell: number): string {
  const name = capital(mosaicPlace(cell, state.cols));
  const tile = state.cover[cell] as number;
  if (tile === -1) return `${name}, empty`;
  return state.locked[tile] ? `${name}, tile ${tile + 1}, part of the puzzle` : `${name}, tile ${tile + 1}`;
}

/** Level 1, "Look here": the screen shows only the highlight; this is what a screen reader hears. */
export function mosaicHintLookText(step: MosaicHintStep, cols: number): string {
  return fill(MOSAIC_HINT_LOOK_SPOKEN, { cell: mosaicPlace(step.focus_cell, cols) });
}

/** Level 2, "Here's why": plain words, true for this board. */
export function mosaicHintExplanation(step: MosaicHintStep, state: Pick<MosaicState, 'shapes' | 'turns'>): string {
  const template = step.only_one ? MOSAIC_HINT_TEMPLATES.only_one : MOSAIC_HINT_TEMPLATES.fits_here;
  return fill(template, { ...tileValues(state, step.tile), spot: MOSAIC_SPOT_WORDS[step.spot] });
}

/** Player-facing (and screen-reader) text for a message. Nothing here reads as failing. */
export function mosaicMessageText(message: MosaicMessage, state: MosaicState): string {
  switch (message.kind) {
    case 'pick_tile':
    case 'off_board':
    case 'overlap':
    case 'locked':
    case 'undone':
    case 'nothing_to_undo':
    case 'solved':
    case 'revealed':
      return MOSAIC_MESSAGES[message.kind];
    case 'selected':
    case 'deselected':
    case 'turned':
    case 'lifted':
      return fill(MOSAIC_MESSAGES[message.kind], tileValues(state, message.tile));
    case 'placed': {
      const pos = state.placed[message.tile];
      const cell = pos ? mosaicPlace(pos.row * state.cols + pos.col, state.cols) : '';
      return fill(MOSAIC_MESSAGES.placed, { ...tileValues(state, message.tile), cell });
    }
    case 'hint': {
      const pos = state.placed[message.tile];
      const cell = pos ? mosaicPlace(pos.row * state.cols + pos.col, state.cols) : '';
      return fill(MOSAIC_HINT_SHOW_SPOKEN, { ...tileValues(state, message.tile), cell });
    }
    case 'hint_look':
      return mosaicHintLookText(message.step, state.cols);
    case 'hint_why':
      return mosaicHintExplanation(message.step, state);
    case 'in_the_way_offer':
      return MOSAIC_IN_THE_WAY_OFFER;
    case 'in_the_way_shown':
      return fill(MOSAIC_IN_THE_WAY_SHOWN, tileValues(state, message.tile));
  }
}
