import type { SudokuHintTechnique } from './hints';

/**
 * Every player-facing word of the teaching hints. Plain language, no jargon, nothing that reads as
 * failing. Placeholders in braces are filled by `sudokuHintExplanation` in messages.ts:
 * {cell} "row 4 column 5", {digit}, {unit} "row" | "column" | "box", {others} the other two kinds
 * of unit, {line} / {box} "row 3" / "box 2", {a} / {b} the pair's digits, {then} the follow-on sentence.
 */

export const SUDOKU_HINT_NAMES: Record<SudokuHintTechnique, string> = {
  only_number: 'Only number',
  only_spot: 'Only spot',
  pair: 'Pair',
  lined_up: 'Lined up',
};

export const SUDOKU_HINT_LEVEL_TITLES = {
  1: 'Look here',
  2: 'Here’s why',
  3: 'Show me',
} as const;

export const SUDOKU_HINT_TEMPLATES = {
  only_number: '{cell} can only be {digit}. Every other number is already in its row, column or box.',
  only_spot: 'In this {unit}, a {digit} fits in just one square. Every other open square already sees a {digit} in its {others}.',
  pair: 'In this {unit}, two squares can only be {a} or {b}, so those two numbers belong in them. No other square in this {unit} can be {a} or {b}. {then}',
  lined_up_in_box: 'In this box, a {digit} can only go in {line}. So the {digit} for {line} is in this box, and no other square in {line} can be {digit}. {then}',
  lined_up_in_line: 'In this {unit}, a {digit} can only go in {box}. So the {digit} for {box} is in this {unit}, and no other square in {box} can be {digit}. {then}',
  then_only_number: 'That leaves {cell} with just one number: {digit}.',
  then_only_spot: 'That leaves {cell} as the only spot for a {digit} in its {unit}.',
} as const;

/** Spoken at level 1, where the screen shows only the highlight. */
export const SUDOKU_HINT_LOOK_SPOKEN = 'Look here: {line}.';

/** Spoken when level 3 places the digit. */
export const SUDOKU_HINT_SHOW_SPOKEN = 'Show me: {cell} is {digit}.';

/** The wrong-entry check: offered before any technique hint while an entry doesn't fit. */
export const SUDOKU_CHECK_OFFER = 'One of your numbers doesn’t fit — want to see which?';
export const SUDOKU_CHECK_SHOWN = 'This one doesn’t fit: {cell}.';
export const SUDOKU_CHECK_YES = 'Yes, show me';
export const SUDOKU_CHECK_NO = 'No thanks';
export const SUDOKU_HINT_CLOSE = 'Close hint';

/** Added to a cell's accessible name while a hint highlights it. */
export const SUDOKU_HINT_CELL_LABELS = {
  area: 'hint area',
  target: 'hint: this square',
  reason: 'hint: this helps explain',
  doesnt_fit: 'doesn’t fit',
} as const;

/** The Hint button says what the next tap does. */
export const SUDOKU_HINT_BUTTON = {
  start: 'Hint',
  why: 'Hint: Here’s why',
  show: 'Hint: Show me',
} as const;

/** For each kind of unit, the other two: where the blocking digits sit for an "Only spot". */
export const SUDOKU_OTHER_UNITS = {
  row: 'column or box',
  col: 'row or box',
  box: 'row or column',
} as const;

export const SUDOKU_UNIT_WORDS = {
  row: 'row',
  col: 'column',
  box: 'box',
} as const;
