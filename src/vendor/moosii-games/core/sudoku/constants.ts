/** Stable game identifier used in puzzle files and completion events. Never shown to players. */
export const SUDOKU_GAME_ID = 'sudoku' as const;

/** The only place the player-facing name is defined. Placeholder until product picks a name. */
export const SUDOKU_DISPLAY_NAME = 'Sudoku';

export const SUDOKU_PUZZLE_SCHEMA_VERSION = 1 as const;
export const SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION = 2 as const;

export const SUDOKU_DIFFICULTIES = ['gentle', 'medium', 'harder'] as const;
export const SUDOKU_SIZES = [6, 9] as const;

/** What marks an empty cell in `givens`. */
export const SUDOKU_EMPTY = '.';
