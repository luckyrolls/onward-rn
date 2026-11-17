import type { SudokuMessage, SudokuState } from './engine';
import { sudokuGeometry } from './grid';
import type { SudokuHintStep, SudokuUnitRef } from './hints';
import {
  SUDOKU_CHECK_OFFER,
  SUDOKU_CHECK_SHOWN,
  SUDOKU_HINT_LOOK_SPOKEN,
  SUDOKU_HINT_NAMES,
  SUDOKU_HINT_SHOW_SPOKEN,
  SUDOKU_HINT_TEMPLATES,
  SUDOKU_OTHER_UNITS,
  SUDOKU_UNIT_WORDS,
} from './hintText';

const place = (cell: number, size: number) => `row ${Math.floor(cell / size) + 1} column ${(cell % size) + 1}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "row 4", "column 2", "box 5" (boxes count left to right, top to bottom). */
export function sudokuUnitName(unit: SudokuUnitRef): string {
  return `${SUDOKU_UNIT_WORDS[unit.type]} ${unit.index + 1}`;
}

/** Fill a template's {placeholders}, capitalising the start of each sentence. */
function fill(template: string, values: Record<string, string | number>): string {
  const text = template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? '')).trim();
  return text.replace(/(^|[.!?]\s+)([a-z])/g, (_, lead: string, ch: string) => lead + ch.toUpperCase());
}

/** The player-facing name of a step's technique: "Only number", "Only spot", "Pair" or "Lined up". */
export function sudokuHintName(step: SudokuHintStep): string {
  return SUDOKU_HINT_NAMES[step.technique];
}

/** Level 2, "Here's why": one or two plain sentences about this puzzle. */
export function sudokuHintExplanation(step: SudokuHintStep, size: number): string {
  const cell = place(step.target_cells[0] as number, size);
  const unit = SUDOKU_UNIT_WORDS[step.unit.type];
  const then = step.then
    ? fill(step.then.technique === 'only_number' ? SUDOKU_HINT_TEMPLATES.then_only_number : SUDOKU_HINT_TEMPLATES.then_only_spot, {
        cell,
        digit: step.digit,
        unit: SUDOKU_UNIT_WORDS[step.then.unit.type],
      })
    : '';
  switch (step.technique) {
    case 'only_number':
      return fill(SUDOKU_HINT_TEMPLATES.only_number, { cell, digit: step.digit });
    case 'only_spot':
      return fill(SUDOKU_HINT_TEMPLATES.only_spot, { unit, digit: step.digit, others: SUDOKU_OTHER_UNITS[step.unit.type] });
    case 'pair': {
      const [a, b] = step.pair_digits ?? [0, 0];
      return fill(SUDOKU_HINT_TEMPLATES.pair, { unit, a, b, then });
    }
    case 'lined_up': {
      const l = step.lined_up;
      if (!l) return then;
      const template = l.confined_by === 'box' ? SUDOKU_HINT_TEMPLATES.lined_up_in_box : SUDOKU_HINT_TEMPLATES.lined_up_in_line;
      return fill(template, { unit, digit: l.digit, line: sudokuUnitName(l.line), box: sudokuUnitName(l.box), then });
    }
  }
}

/** Level 1, "Look here": shows only the highlight; this is what a screen reader hears. */
export function sudokuHintLookText(step: SudokuHintStep): string {
  return fill(SUDOKU_HINT_LOOK_SPOKEN, { line: sudokuUnitName(step.unit) });
}

/** Digits noted in a cell, in order. */
export function sudokuNoteDigits(mask: number, size: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= size; d++) if (mask & (1 << (d - 1))) out.push(d);
  return out;
}

/** Which units also contain this cell's digit, e.g. ["row", "box"]. Never looks at the solution. */
export function sudokuRepeatsIn(state: Pick<SudokuState, 'grid' | 'size'>, cell: number): string[] {
  const digit = state.grid[cell] as number;
  if (!digit) return [];
  const { rows, cols, boxes, boxOf } = sudokuGeometry(state.size);
  const named: [string, number[]][] = [
    ['row', rows[Math.floor(cell / state.size)] as number[]],
    ['column', cols[cell % state.size] as number[]],
    ['box', boxes[boxOf[cell] as number] as number[]],
  ];
  return named.filter(([, unit]) => unit.some((c) => c !== cell && state.grid[c] === digit)).map(([name]) => name);
}

function repeats(state: SudokuState, cell: number): string {
  const units = sudokuRepeatsIn(state, cell);
  return units.length ? ` It is also in its ${units.join(' and ')}.` : '';
}

/** Accessible name for a cell, e.g. "Row 3 column 5, given 7" or "Row 3 column 5, notes 2 4". */
export function sudokuCellLabel(state: SudokuState, cell: number, options: { showConflicts?: boolean } = {}): string {
  const { showConflicts = true } = options;
  const name = capital(place(cell, state.size));
  const digit = state.grid[cell] as number;
  if (digit === 0) {
    const notes = sudokuNoteDigits(state.notes[cell] as number, state.size);
    return notes.length ? `${name}, notes ${notes.join(' ')}` : `${name}, empty`;
  }
  const units = showConflicts ? sudokuRepeatsIn(state, cell) : [];
  const also = units.length ? `, also in its ${units.join(' and ')}` : '';
  return state.givens[cell] !== 0 ? `${name}, given ${digit}${also}` : `${name}, ${digit}${also}`;
}

/** Player-facing (and screen-reader) text for a message. Nothing here reads as failing. */
export function sudokuMessageText(message: SudokuMessage, state: SudokuState, options: { showConflicts?: boolean } = {}): string {
  const { showConflicts = true } = options;
  const { size } = state;
  switch (message.kind) {
    case 'pick_cell':
      return 'Pick a cell first.';
    case 'locked':
      return 'That number is part of the puzzle.';
    case 'cell_filled':
      return 'Clear this cell to add notes to it.';
    case 'placed':
      return `${capital(place(message.cell, size))} is now ${message.digit}.${showConflicts ? repeats(state, message.cell) : ''}`;
    case 'cleared':
      return `${capital(place(message.cell, size))} cleared.`;
    case 'note_added':
      return `Note ${message.digit} added to ${place(message.cell, size)}.`;
    case 'note_removed':
      return `Note ${message.digit} removed from ${place(message.cell, size)}.`;
    case 'notes_mode':
      return message.on ? 'Notes on.' : 'Notes off.';
    case 'undone':
      return 'Undone.';
    case 'nothing_to_undo':
      return 'Nothing to undo.';
    case 'hint_look':
      return sudokuHintLookText(message.step);
    case 'hint_why':
      return `${sudokuHintName(message.step)}. ${sudokuHintExplanation(message.step, size)}`;
    case 'hint':
      return fill(SUDOKU_HINT_SHOW_SPOKEN, { cell: place(message.cell, size), digit: message.digit });
    case 'check_offer':
      return SUDOKU_CHECK_OFFER;
    case 'check_shown':
      return fill(SUDOKU_CHECK_SHOWN, { cell: place(message.cell, size) });
    case 'solved':
      return 'The grid is complete.';
    case 'revealed':
      return 'Here is the finished grid.';
  }
}
