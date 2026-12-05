import { toLocalDateString } from '../date';
import { SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION, SUDOKU_GAME_ID } from './constants';
import type { SudokuState } from './engine';
import type { SudokuCompletionEvent } from './types';

/** Build the completion event for a finished game, or null while it is still in play. */
export function buildSudokuCompletionEvent(state: SudokuState, completedAt: Date): SudokuCompletionEvent | null {
  if (state.status === 'playing') return null;
  return {
    schema_version: SUDOKU_COMPLETION_EVENT_SCHEMA_VERSION,
    game: SUDOKU_GAME_ID,
    puzzle_id: state.puzzle.puzzle_id,
    daily_date: state.puzzle.daily_date,
    difficulty: state.puzzle.difficulty,
    size: state.puzzle.size,
    outcome: state.status,
    hints_used: state.hintsUsed,
    hint_steps_viewed: state.hintStepsViewed,
    used_notes: state.usedNotes,
    completed_local_date: toLocalDateString(completedAt),
  };
}
