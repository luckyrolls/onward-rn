import type {
  SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION,
  SUDOKU_DIFFICULTIES,
  SUDOKU_GAME_ID,
  SUDOKU_PUZZLE_SCHEMA_VERSION,
  SUDOKU_SIZES,
} from './constants';

export type SudokuDifficulty = (typeof SUDOKU_DIFFICULTIES)[number];
export type SudokuSize = (typeof SUDOKU_SIZES)[number];

/**
 * A "sudoku" puzzle file: the contract documented in docs/puzzle-schema.md. Shared by everyone in
 * every domain, one per difficulty per date, generated ahead of time and never at runtime.
 */
export interface SudokuPuzzle {
  schema_version: typeof SUDOKU_PUZZLE_SCHEMA_VERSION;
  game: typeof SUDOKU_GAME_ID;
  /** Always "sudoku-<daily_date>-<difficulty>". */
  puzzle_id: string;
  /** YYYY-MM-DD. */
  daily_date: string;
  difficulty: SudokuDifficulty;
  /** gentle is 6 (2-row x 3-column boxes); medium and harder are 9. */
  size: SudokuSize;
  /** Row by row, size x size characters: digits 1..size, "." for empty. */
  givens: string;
  /** Row by row, size x size digits. */
  solution: string;
}

/** Emitted once when a game ends. No points, no time, no mistake count. */
export interface SudokuCompletionEvent {
  schema_version: typeof SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION;
  game: typeof SUDOKU_GAME_ID;
  puzzle_id: string;
  daily_date: string;
  difficulty: SudokuDifficulty;
  size: SudokuSize;
  outcome: 'solved' | 'revealed';
  /** Digits placed by "Show me" (hint level 3). */
  hints_used: number;
  /** "Look here" and "Here's why" views (hint levels 1 and 2). */
  hint_steps_viewed: number;
  used_notes: boolean;
  completed_local_date: string;
}

/** The version 1 event, sent by apps from before teaching hints. Readers still accept it. */
export type SudokuCompletionEventV1 = Omit<SudokuCompletionEvent, 'schema_version' | 'hint_steps_viewed'> & { schema_version: 1 };
