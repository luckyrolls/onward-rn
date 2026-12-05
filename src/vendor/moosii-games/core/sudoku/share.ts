import { SUDOKU_DISPLAY_NAME } from './constants';
import type { SudokuDifficulty, SudokuPuzzle } from './types';

const DIFFICULTY_TEXT: Record<SudokuDifficulty, string> = { gentle: 'Gentle', medium: 'Medium', harder: 'Harder' };

/**
 * Title, date and difficulty, then "Solved ✓" (or "Done" if revealed). The date is the only number:
 * no puzzle digits, no time, no hint count.
 */
export function buildSudokuShareText(puzzle: SudokuPuzzle, outcome: 'solved' | 'revealed'): string {
  return `${SUDOKU_DISPLAY_NAME} ${puzzle.daily_date} ${DIFFICULTY_TEXT[puzzle.difficulty]}\n${outcome === 'solved' ? 'Solved ✓' : 'Done'}`;
}
