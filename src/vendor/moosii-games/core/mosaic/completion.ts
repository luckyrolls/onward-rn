import { toLocalDateString } from '../date';
import { MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION, MOSAIC_GAME_ID } from './constants';
import type { MosaicState } from './engine';
import type { MosaicCompletionEvent } from './types';

/** Build the completion event for a finished game, or null while it is still in play. */
export function buildMosaicCompletionEvent(state: MosaicState, completedAt: Date): MosaicCompletionEvent | null {
  if (state.status === 'playing') return null;
  return {
    schema_version: MOSAIC_COMPLETION_EVENT_SCHEMA_VERSION,
    game: MOSAIC_GAME_ID,
    puzzle_id: state.puzzle.puzzle_id,
    daily_date: state.puzzle.daily_date,
    difficulty: state.puzzle.difficulty,
    outcome: state.status,
    hints_used: state.hintsUsed,
    hint_steps_viewed: state.hintStepsViewed,
    completed_local_date: toLocalDateString(completedAt),
  };
}
